import uuid
from datetime import datetime, date, timedelta, timezone

from sqlalchemy import and_, func, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from . import models, schemas, security
from .utils import (
    DASHBOARD_TIMEZONE,
    DASHBOARD_TZ,
    MAX_CLOCK_SKEW_SECONDS,
    MAX_IDLE_SECONDS,
    generate_association_code,
    local_day_bounds_utc,
)

REALTIME_DISPLAY_WINDOW_HOURS = 24  # até quando um colaborador some da lista por falta de dados
IDLE_AFTER_SECONDS = 300     # >5min sem novo evento -> "ausente"
OFFLINE_AFTER_SECONDS = 900  # >15min sem novo evento -> "offline" (mas ainda aparece na lista)

# Users
def list_users(db: Session, manager_id: uuid.UUID) -> list[models.User]:
    """Colaboradores da equipe do gestor (nunca os de outras equipes)"""
    return (
        db.query(models.User)
          .filter(models.User.manager_id == manager_id)
          .order_by(models.User.username)
          .all()
    )


# Associação do colaborador ao gestor
class InvalidAssociationCodeError(Exception):
    """Nenhum gestor possui o código informado"""


class AlreadyAssociatedError(Exception):
    """O colaborador já pertence à equipe de outro gestor"""


def get_manager_by_association_code(
        db: Session,
        code: str
) -> models.Manager | None:
    return (
        db.query(models.Manager)
          .filter(models.Manager.association_code == code)
          .first()
    )


def associate_collaborator(
        db: Session,
        association_code: str,
        username: str,
        machine_name: str,
) -> tuple[models.User, bool]:
    """
    Vincula o colaborador (identificado pelo usuário Windows) ao gestor dono
    do código. Devolve (colaborador, já_associado)

    - Código inexistente: InvalidAssociationCodeError, nada é gravado.
    - Já pertence a este gestor: idempotente, só atualiza a máquina.
    - Pertence a outro gestor: AlreadyAssociatedError (o vínculo não é
      transferido por quem apenas conhece um código).
    """
    manager = get_manager_by_association_code(db, association_code)

    if manager is None:
        raise InvalidAssociationCodeError()

    for attempt in range(2):
        user = (
            db.query(models.User)
              .filter(models.User.username == username)
              .first()
        )

        if user is not None:
            if user.manager_id == manager.id:
                already = True
            elif user.manager_id is None:
                already = False
            else:
                raise AlreadyAssociatedError()

            user.manager_id = manager.id
            user.machine_name = machine_name
            db.commit()
            db.refresh(user)

            return user, already

        user = models.User(
            username=username,
            machine_name=machine_name,
            manager_id=manager.id,
        )

        db.add(user)

        try:
            db.commit()
        except IntegrityError:
            # Mesmo usuário registrado simultaneamente: relê e segue o fluxo
            db.rollback()
            continue

        db.refresh(user)

        return user, False

    raise AlreadyAssociatedError()


# Managers (autenticação do gestor)
class EmailAlreadyRegisteredError(Exception):
    """Já existe um gestor com este e-mail"""


def get_manager_by_email(db: Session, email: str) -> models.Manager | None:
    return (
        db.query(models.Manager)
          .filter(models.Manager.email == email.strip().lower())
          .first()
    )


MAX_ASSOCIATION_CODE_ATTEMPTS = 10


class AssociationCodeUnavailableError(Exception):
    """Não foi possível gerar um código de associação único"""


def _association_code_in_use(db: Session, code: str) -> bool:
    return (
        db.query(models.Manager.id)
          .filter(models.Manager.association_code == code)
          .first()
    ) is not None


def _new_unused_association_code(db: Session) -> str:
    for _ in range(MAX_ASSOCIATION_CODE_ATTEMPTS):
        code = generate_association_code()

        if not _association_code_in_use(db, code):
            return code

    raise AssociationCodeUnavailableError()


def create_manager(
        db: Session,
        manager: schemas.ManagerCreate
) -> models.Manager:
    if get_manager_by_email(db, manager.email):
        raise EmailAlreadyRegisteredError(manager.email)

    password_hash = security.hash_password(manager.password)

    for _ in range(MAX_ASSOCIATION_CODE_ATTEMPTS):
        code = _new_unused_association_code(db)
        db_manager = models.Manager(
            email=manager.email,
            password_hash=password_hash,
            association_code=code,
        )

        db.add(db_manager)

        try:
            db.commit()
        except IntegrityError:
            db.rollback()

            # Duas violações possíveis no índice único: o código sorteado
            # foi usado por outra requisição simultânea (tenta de novo) ou
            # o e-mail foi cadastrado simultaneamente (409).
            if _association_code_in_use(db, code):
                continue

            raise EmailAlreadyRegisteredError(manager.email) from None

        db.refresh(db_manager)

        return db_manager

    raise AssociationCodeUnavailableError()


def ensure_association_code(
        db: Session,
        manager: models.Manager
) -> models.Manager:
    """
    Garante que o gestor tenha um código de associação (gestores criados
    antes desta funcionalidade, caso a migração ainda não tenha rodado)
    """
    if manager.association_code:
        return manager

    for _ in range(MAX_ASSOCIATION_CODE_ATTEMPTS):
        manager.association_code = _new_unused_association_code(db)

        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            continue

        db.refresh(manager)

        return manager

    raise AssociationCodeUnavailableError()


def authenticate_manager(
        db: Session,
        email: str,
        password: str
) -> models.Manager | None:
    """
    Retorna o gestor se e-mail e senha conferem, senão None. Não diferencia
    "e-mail inexistente" de "senha incorreta" (nem no tempo de resposta)
    """
    manager = get_manager_by_email(db, email)

    if manager is None:
        security.verify_password(password, security.DUMMY_PASSWORD_HASH)
        return None

    if not security.verify_password(password, manager.password_hash):
        return None

    return manager


# Tasks
class InvalidCollaboratorsError(Exception):
    """
    Algum colaborador não existe ou não pertence à equipe do gestor
    """

    def __init__(self, invalid_ids: list[uuid.UUID]):
        super().__init__(invalid_ids)

        self.invalid_ids = invalid_ids


def _get_team_collaborators(
        db: Session,
        manager_id: uuid.UUID,
        collaborator_ids: list[uuid.UUID]
) -> list[models.User]:
    """
    Resolve os ids em colaboradores da equipe do gestor
    (`user.manager_id == manager_id`)

    Ids repetidos são ignorados
    """
    ids = tuple(dict.fromkeys(collaborator_ids))

    if not ids:
        return []

    users = (
        db.query(models.User)
          .filter(
              models.User.id.in_(ids),
              models.User.manager_id == manager_id,
          )
          .all()
    )

    found = {user.id for user in users}
    invalid = [user_id for user_id in ids if user_id not in found]

    if invalid:
        raise InvalidCollaboratorsError(invalid)

    return users


def list_tasks(db: Session, manager_id: uuid.UUID) -> list[models.Task]:
    return (
        db.query(models.Task)
          .options(selectinload(models.Task.collaborators))
          .filter(models.Task.manager_id == manager_id)
          .order_by(models.Task.created_at.desc(), models.Task.id.desc())
          .all()
    )


def list_tasks_for_collaborator(
        db: Session,
        user: models.User,
) -> list[models.Task]:
    """
    Tasks atribuídas ao colaborador e que pertencem ao gestor atual dele,
    da mais nova à mais antiga. Tasks de colegas, de outras equipes ou de um
    gestor anterior não entram
    """
    if user.manager_id is None:
        return []

    return (
        db.query(models.Task)
          .join(
              models.task_assignments,
              models.task_assignments.c.task_id == models.Task.id,
          )
          .filter(
              models.task_assignments.c.user_id == user.id,
              models.Task.manager_id == user.manager_id,
          )
          .order_by(models.Task.created_at.desc(), models.Task.id.desc())
          .all()
    )


def get_task(
        db: Session,
        manager_id: uuid.UUID,
        task_id: uuid.UUID
) -> models.Task | None:
    """
    Só devolve a task se ela pertencer ao gestor; task de outro gestor
    é tratada como inexistente
    """
    return (
        db.query(models.Task)
          .options(selectinload(models.Task.collaborators))
          .filter(
              models.Task.id == task_id,
              models.Task.manager_id == manager_id,
          )
          .first()
    )


def create_task(
        db: Session,
        manager_id: uuid.UUID,
        task: schemas.TaskCreate
) -> models.Task:
    collaborators = _get_team_collaborators(
        db, manager_id, task.collaborator_ids
    )

    db_task = models.Task(
        manager_id=manager_id,
        title=task.title,
        description=task.description,
        collaborators=collaborators,
    )

    db.add(db_task)
    db.commit()
    db.refresh(db_task)

    return db_task


def update_task(
        db: Session,
        db_task: models.Task,
        task_update: schemas.TaskUpdate
) -> models.Task:
    changes = task_update.model_dump(exclude_unset=True)

    # Valida a equipe antes de alterar qualquer campo
    if "collaborator_ids" in changes:
        db_task.collaborators = _get_team_collaborators(
            db, db_task.manager_id, changes.pop("collaborator_ids")
        )

    for field, value in changes.items():
        setattr(db_task, field, value)

    if task_update.model_fields_set:
        # Trocar só os colaboradores não altera a linha da task
        db_task.updated_at = func.now()

    db.commit()
    db.refresh(db_task)

    return db_task


def delete_task(db: Session, db_task: models.Task) -> None:
    # O histórico de atividades nunca é apagado junto com a task: só perde o
    # vínculo. O `ON DELETE SET NULL` da FK faz isso no PostgreSQL; fazer
    # aqui também garante o mesmo resultado em bancos sem FK ativa (SQLite)
    (
        db.query(models.ActivityLog)
          .filter(models.ActivityLog.task_id == db_task.id)
          .update({models.ActivityLog.task_id: None},
                  synchronize_session=False)
    )

    db.delete(db_task)
    db.commit()


# Categories
def list_categories(db: Session) -> list[models.Category]:
    return (
        db.query(models.Category)
          .order_by(models.Category.name)
          .all()
    )


def create_category(
        db: Session,
        category: schemas.CategoryCreate
) -> models.Category:
    db_category = models.Category(**category.model_dump())

    db.add(db_category)
    db.commit()
    db.refresh(db_category)

    return db_category


# Categorization Rules
def list_rules(db: Session) -> list[models.CategorizationRule]:
    return (
        db.query(models.CategorizationRule)
          .all()
    )


def create_rule(
        db: Session,
        rule: schemas.CategorizationRuleCreate
) -> models.CategorizationRule:
    db_rule = models.CategorizationRule(**rule.model_dump())

    db.add(db_rule)
    db.commit()
    db.refresh(db_rule)

    return db_rule


def update_rule(
    db: Session,
    rule_id: uuid.UUID,
    rule_update: schemas.CategorizationRuleUpdate
) -> models.CategorizationRule | None:
    db_rule = (
        db.query(models.CategorizationRule)
          .filter(models.CategorizationRule.id == rule_id)
          .first()
    )

    if not db_rule: return None

    for field, value in rule_update.model_dump(exclude_unset=True).items():
        setattr(db_rule, field, value)

    db.commit()
    db.refresh(db_rule)

    return db_rule


def delete_rule(db: Session, rule_id: uuid.UUID) -> bool:
    db_rule = (
        db.query(models.CategorizationRule)
          .filter(models.CategorizationRule.id == rule_id)
          .first()
    )

    if not db_rule: return False

    db.delete(db_rule)
    db.commit()

    return True


def categorize(
        db: Session,
        process_name: str | None,
        window_title: str | None
) -> uuid.UUID | None:
    """
    Retorna o category_id da primeira regra que casar,
    ou None ("Outros"/sem categoria).
    """
    return _match_category(list_rules(db), process_name, window_title)


def _match_category(
        rules: list[models.CategorizationRule],
        process_name: str | None,
        window_title: str | None
) -> uuid.UUID | None:
    """`categorize` sobre regras já carregadas (evita uma consulta por item)"""
    tgt = {
        "process": (process_name or "").lower(),
        "title": (window_title or "").lower(),
    }

    for rule in rules:
        keyword = rule.keyword.lower()
        field = (
            rule.match_field.value if hasattr(rule.match_field, "value")
            else rule.match_field
        )
        target = tgt.get(field, f"{process_name} {window_title}")

        if keyword in target: return rule.category_id

    return None


# Activity Logs
def _assigned_task_id(
        db: Session,
        task_id: uuid.UUID | None,
        user: models.User,
) -> uuid.UUID | None:
    """
    `task_id` se a task for do gestor do colaborador e estiver atribuída a
    ele; senão None. A leitura é preservada sem vínculo em vez de recusada,
    para o Agente não perder registros por uma task desatualizada
    """
    if task_id is None or user.manager_id is None:
        return None

    assigned = (
        db.query(models.Task.id)
          .join(
              models.task_assignments,
              models.task_assignments.c.task_id == models.Task.id,
          )
          .filter(
              models.Task.id == task_id,
              models.Task.manager_id == user.manager_id,
              models.task_assignments.c.user_id == user.id,
          )
          .first()
    )

    return task_id if assigned else None


def _find_capture(
        db: Session,
        user_id: uuid.UUID,
        hostname: str,
        process_name: str,
        captured_at: datetime,
) -> models.ActivityLog | None:
    """Leitura de `POST /activities/` já gravada com esta chave de reenvio"""
    return (
        db.query(models.ActivityLog)
          .filter(
              models.ActivityLog.user_id == user_id,
              models.ActivityLog.hostname == hostname,
              models.ActivityLog.process_name == process_name,
              models.ActivityLog.captured_at == captured_at,
              models.ActivityLog.started_at.is_(None),
          )
          .first()
    )


def create_activity_log(
        db: Session,
        log: schemas.ActivityLogCreate,
        user: models.User,
) -> tuple[models.ActivityLog, bool]:
    """
    Grava a leitura no colaborador autenticado (`user`, vindo do token do
    Agente). O `username` do payload é ignorado de propósito

    É idempotente: o reenvio da mesma leitura (mesma máquina, processo e
    `captured_at`) devolve o registro já gravado, e o primeiro prevalece,
    sem somar a duração de novo. Devolve `(registro, criado)`. Sem
    `captured_at` não há como reconhecer um reenvio e a leitura é sempre nova
    """
    key = (user.id, log.hostname, log.process_name, log.captured_at)

    if log.captured_at is not None:
        existing = _find_capture(db, *key)

        if existing is not None:
            return existing, False

    category_id = categorize(db, log.process_name, log.window_title)

    db_log = models.ActivityLog(
        user_id=user.id,
        hostname=log.hostname,
        process_name=log.process_name,
        window_title=log.window_title,
        duration_seconds=log.duration_seconds,
        category_id=category_id,
        task_id=_assigned_task_id(db, log.task_id, user),
        is_idle=log.is_idle,
        captured_at=log.captured_at or datetime.now(timezone.utc),
    )

    db.add(db_log)

    try:
        db.commit()
    except IntegrityError:
        # Outro reenvio da mesma leitura gravou entre a consulta e o commit
        db.rollback()

        existing = (
            _find_capture(db, *key) if log.captured_at is not None else None
        )

        if existing is None:
            raise

        return existing, False

    db.refresh(db_log)

    return db_log, True


class ActivitySyncConflictError(Exception):
    """
    Lotes simultâneos disputaram os mesmos registros mais vezes do que o
    limite de tentativas; o Agente deve reenviar o lote
    """


def _as_utc(value: datetime) -> datetime:
    # SQLite (usado nos testes) devolve datetimes sem fuso; o Postgres, com
    # fuso. Em ambos os casos o valor está em UTC
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


def _dedup_key(
        hostname: str,
        process_name: str,
        started_at: datetime
) -> tuple[str, str, datetime]:
    """Chave de deduplicação dentro de um colaborador (`user_id` fixo)"""
    return hostname, process_name, _as_utc(started_at)


def _existing_dedup_keys(
        db: Session,
        user_id: uuid.UUID,
        started_ats: set[datetime],
) -> set[tuple[str, str, datetime]]:
    rows = (
        db.query(
            models.ActivityLog.hostname,
            models.ActivityLog.process_name,
            models.ActivityLog.started_at,
        )
        .filter(
            models.ActivityLog.user_id == user_id,
            models.ActivityLog.started_at.in_(started_ats),
        )
        .all()
    )

    return ({
        _dedup_key(host, process, started)
        for host, process, started in rows
    })


def _team_task_ids(
        db: Session,
        manager_id: uuid.UUID,
        task_ids: set[uuid.UUID],
) -> set[uuid.UUID]:
    """Subconjunto de `task_ids` que pertence ao gestor"""
    if not task_ids:
        return set()

    rows = (
        db.query(models.Task.id)
          .filter(
              models.Task.id.in_(task_ids),
              models.Task.manager_id == manager_id,
          )
          .all()
    )

    return {task_id for (task_id,) in rows}


def sync_activity_logs(
        db: Session,
        items: list[schemas.ActivitySyncItem],
        user: models.User,
) -> schemas.ActivitySyncResponse:
    """
    Persiste um lote de períodos de utilização do colaborador autenticado
    (`user`, vindo do token do Agente) de forma idempotente

    - Duplicado = mesmo usuário, máquina, processo e início. É ignorado
      (o registro original é mantido) mas continua confirmado, para o Agente
      poder marcá-lo como sincronizado após um reenvio
    - Task inexistente ou de outro gestor: só aquele item é rejeitado; os
      demais são gravados, para um registro ruim não travar a fila do Agente
    - Lotes simultâneos: o índice único `uq_activity_dedup` decide; quem
      perde a corrida refaz a consulta de existentes e segue
    """
    rules = list_rules(db)
    valid_tasks = _team_task_ids(
        db,
        user.manager_id,
        {item.task_id for item in items if item.task_id is not None},
    )

    accepted: list[schemas.ActivitySyncItem] = []
    rejected: list[schemas.ActivitySyncRejected] = []
    REJECT_TASK_NOT_FOUND = "task_not_found"

    for item in items:
        if item.task_id is not None and item.task_id not in valid_tasks:
            rejected.append(schemas.ActivitySyncRejected(
                client_id=item.client_id, reason=REJECT_TASK_NOT_FOUND
            ))
        else:
            accepted.append(item)

    created = 0

    if accepted:
        started_ats = {item.started_at for item in accepted}
        SYNC_MAX_ATTEMPTS = 3

        for _ in range(SYNC_MAX_ATTEMPTS):
            seen = _existing_dedup_keys(db, user.id, started_ats)
            new_rows = []

            for item in accepted:
                key = _dedup_key(
                    item.hostname, item.process_name, item.started_at
                )

                if key in seen:
                    continue

                seen.add(key)
                new_rows.append(models.ActivityLog(
                    user_id=user.id,
                    hostname=item.hostname,
                    process_name=item.process_name,
                    window_title=item.window_title,
                    duration_seconds=int(
                        (item.ended_at - item.started_at).total_seconds()
                    ),
                    category_id=_match_category(
                        rules, item.process_name, item.window_title
                    ),
                    task_id=item.task_id,
                    scope=item.scope.value,
                    started_at=item.started_at,
                    ended_at=item.ended_at,
                    # Último instante conhecido da atividade: mantém o
                    # painel em tempo real e o sumário diário coerentes
                    captured_at=item.ended_at,
                ))

            db.add_all(new_rows)

            try:
                db.commit()
            except IntegrityError:
                db.rollback()
                continue

            created = len(new_rows)

            break
        else:
            raise ActivitySyncConflictError()

    return schemas.ActivitySyncResponse(
        confirmed_ids=[item.client_id for item in accepted],
        created=created,
        duplicates=len(accepted) - created,
        rejected=rejected,
    )


# Realtime View
def _realtime_status(
        seconds_since: int,
        is_idle: bool,
        *,
        idle_after: int = IDLE_AFTER_SECONDS,
) -> schemas.RealtimeStatus:
    """
    Falta de comunicação e inatividade são coisas diferentes:
    - offline: nenhuma leitura há mais de `max(OFFLINE_AFTER_SECONDS, idle_after)`;
    - ausente: o Agente comunica, mas reportou inatividade (`is_idle`) ou a
      última leitura passou de `idle_after` (`SystemSettings.idle_timeout_seconds`);
    - online: o Agente comunica e o colaborador está ativo
    """
    offline_after = max(OFFLINE_AFTER_SECONDS, idle_after)

    if seconds_since > offline_after:
        return schemas.RealtimeStatus.offline

    if is_idle or seconds_since > idle_after:
        return schemas.RealtimeStatus.ausente

    return schemas.RealtimeStatus.online


def get_realtime_view(
        db: Session,
        manager_id: uuid.UUID
) -> list[schemas.RealtimeEntry]:
    now = datetime.now(timezone.utc)
    display_cutoff = now - timedelta(hours=REALTIME_DISPLAY_WINDOW_HOURS)
    # Leituras além da tolerância de relógio no futuro (gravadas antes dessa
    # validação existir) não valem como "última atividade"
    future_limit = now + timedelta(seconds=MAX_CLOCK_SKEW_SECONDS)

    # Uma leitura por colaborador: a mais recente por `captured_at`, e em
    # caso de empate (ou de duas máquinas do mesmo colaborador) a de maior id
    ranked = (
        db.query(
            models.ActivityLog.id.label("log_id"),
            func.row_number().over(
                partition_by=models.ActivityLog.user_id,
                order_by=(
                    models.ActivityLog.captured_at.desc(),
                    models.ActivityLog.id.desc(),
                ),
            ).label("position"),
        )
        .join(models.User, models.User.id == models.ActivityLog.user_id)
        .filter(models.User.manager_id == manager_id)
        .filter(models.ActivityLog.captured_at >= display_cutoff)
        .filter(models.ActivityLog.captured_at <= future_limit)
        .subquery()
    )

    rows = (
        db.query(models.ActivityLog, models.User, models.Category)
        .join(ranked, ranked.c.log_id == models.ActivityLog.id)
        .join(models.User, models.User.id == models.ActivityLog.user_id)
        .outerjoin(models.Category,
                   models.Category.id == models.ActivityLog.category_id)
        .filter(ranked.c.position == 1)
        .order_by(models.User.username)
        .all()
    )

    settings = get_settings(db)
    idle_after = settings.idle_timeout_seconds

    result = []

    for log, user, category in rows:
        # Nunca negativo: um relógio do Agente levemente adiantado não pode
        # gerar idade negativa
        seconds_since = max(
            0, int((now - _as_utc(log.captured_at)).total_seconds())
        )

        result.append(
            schemas.RealtimeEntry(
                username=user.username,
                hostname=log.hostname,
                process_name=log.process_name,
                window_title=log.window_title,
                category=category.name if category else None,
                is_idle=log.is_idle,
                seconds_since_last_activity=seconds_since,
                status=_realtime_status(
                    seconds_since, log.is_idle, idle_after=idle_after
                ),
            )
        )

    return result


def get_daily_summary(
        db: Session,
        target_date: date,
        username: str | None = None,
        *,
        manager_id: uuid.UUID,
) -> schemas.DailySummaryResponse:
    # O dia é o dia civil do fuso de negócio, não o dia UTC
    day_start, day_end = local_day_bounds_utc(target_date)

    query = (
        db.query(
            models.User.username,
            models.Category.name.label("category_name"),
            models.Category.color.label("category_color"),
            func.coalesce(func.sum(models.ActivityLog.duration_seconds), 0)
                .label("total_seconds"),
          )
          .join(models.User, models.User.id == models.ActivityLog.user_id)
          .outerjoin(
              models.Category,
              models.Category.id == models.ActivityLog.category_id
          )
          .filter(models.ActivityLog.captured_at >= day_start)
          .filter(models.ActivityLog.captured_at < day_end)
          .filter(models.User.manager_id == manager_id)
    )

    if username:
        query = query.filter(models.User.username == username)

    query = query.group_by(
        models.User.username,
        models.Category.name,
        models.Category.color
    )
    rows = query.all()

    users_map = {}

    for row in rows:
        entry = users_map.setdefault(
            row.username, 
            {"total_seconds": 0, "by_category": []}
        )
        entry["total_seconds"] += row.total_seconds
        entry["by_category"].append(
            schemas.CategorySummary(
                category=row.category_name or "Outros",
                color=row.category_color or "#6B7280",
                total_seconds=row.total_seconds,
            )
        )

    users_summary = [
        schemas.UserDailySummary(
            username=uname,
            total_seconds=data["total_seconds"],
            by_category=data["by_category"]
        )
        for uname, data in users_map.items()
    ]

    return schemas.DailySummaryResponse(
        date=target_date.isoformat(),
        users=users_summary
    )


UNASSIGNED_TASK_TITLE = "Sem Task / Atividades Gerais"


def get_tasks_summary(
        db: Session,
        target_date: date,
        username: str | None = None,
        task_id: uuid.UUID | None = None,
        *,
        manager_id: uuid.UUID,
) -> schemas.TaskSummaryResponse:
    """
    Tempo registrado por task no dia civil de `target_date` (fuso do
    Dashboard), no formato que o Dashboard valida (`validTaskSummary`)

    - Só entram colaboradores da equipe e tasks do gestor.
    - A atividade sem task vira uma linha com `task_id` nulo (some quando se
      filtra por `task_id`). Vínculo com task de outro gestor não entra em
      nenhuma linha.
    - Sem ranking (RN-19): tasks em ordem alfabética, linha geral por último
      e colaboradores em ordem alfabética.
    """
    day_start, day_end = local_day_bounds_utc(target_date)

    query = (
        db.query(
            models.Task.id.label("task_id"),
            models.Task.title,
            models.User.id.label("user_id"),
            models.User.username,
            models.User.full_name,
            func.sum(models.ActivityLog.duration_seconds).label("total"),
        )
        .select_from(models.ActivityLog)
        .join(models.User, models.User.id == models.ActivityLog.user_id)
        .outerjoin(
            models.Task,
            and_(
                models.Task.id == models.ActivityLog.task_id,
                models.Task.manager_id == manager_id,
            ),
        )
        .filter(
            models.ActivityLog.captured_at >= day_start,
            models.ActivityLog.captured_at < day_end,
            models.User.manager_id == manager_id,
            # Sem task, ou com task do próprio gestor (descarta vínculos
            # que o outer join acima não reconheceu)
            or_(
                models.ActivityLog.task_id.is_(None),
                models.Task.id.is_not(None),
            ),
        )
    )

    if username:
        query = query.filter(models.User.username == username)

    if task_id:
        query = query.filter(models.Task.id == task_id)

    rows = query.group_by(
        models.Task.id,
        models.Task.title,
        models.User.id,
        models.User.username,
        models.User.full_name,
    ).all()

    entries: dict[uuid.UUID | None, schemas.TaskSummaryEntry] = {}

    for row in rows:
        entry = entries.setdefault(row.task_id, schemas.TaskSummaryEntry(
            task_id=row.task_id,
            title=row.title if row.task_id else UNASSIGNED_TASK_TITLE,
            total_seconds=0,
            collaborators=[],
        ))

        entry.total_seconds += int(row.total or 0)
        entry.collaborators.append(schemas.TaskCollaboratorOut(
            id=row.user_id, username=row.username, full_name=row.full_name,
        ))

    ordered = sorted(
        entries.values(),
        key=lambda e: (
            e.task_id is None, e.title.casefold(), str(e.task_id or ""),
        ),
    )

    for entry in ordered:
        entry.collaborators.sort(key=lambda c: c.username)

    return schemas.TaskSummaryResponse(
        date=target_date.isoformat(),
        timezone=DASHBOARD_TIMEZONE,
        tasks=ordered,
    )


def get_attendance(
        db: Session,
        target_date: date,
        username: str | None = None,
        *,
        manager_id: uuid.UUID,
) -> schemas.AttendanceResponse:
    """
    Primeiro e último `captured_at` de cada colaborador da equipe no dia
    civil de `target_date` (fuso do Dashboard). Colaborador sem registros no
    dia aparece com os dois campos nulos
    """
    day_start, day_end = local_day_bounds_utc(target_date)

    team = (
        db.query(models.User)
          .filter(models.User.manager_id == manager_id)
          .order_by(models.User.username)
    )

    if username:
        team = team.filter(models.User.username == username)

    users = team.all()

    bounds = {}

    if users:
        rows = (
            db.query(
                models.ActivityLog.user_id,
                func.min(models.ActivityLog.captured_at),
                func.max(models.ActivityLog.captured_at),
            )
            .filter(
                models.ActivityLog.user_id.in_([u.id for u in users]),
                models.ActivityLog.captured_at >= day_start,
                models.ActivityLog.captured_at < day_end,
            )
            .group_by(models.ActivityLog.user_id)
            .all()
        )
        bounds = {user_id: (first, last) for user_id, first, last in rows}

    def local(value: datetime | None) -> datetime | None:
        return None if value is None else _as_utc(value).astimezone(DASHBOARD_TZ)

    return schemas.AttendanceResponse(
        date=target_date.isoformat(),
        timezone=DASHBOARD_TIMEZONE,
        as_of=datetime.now(timezone.utc).astimezone(DASHBOARD_TZ),
        users=[
            schemas.UserAttendance(
                username=user.username,
                first_activity_at=local(bounds.get(user.id, (None, None))[0]),
                last_activity_at=local(bounds.get(user.id, (None, None))[1]),
            )
            for user in users
        ],
    )


def get_task_productivity(
        db: Session,
        task_id: uuid.UUID,
        target_date: date,
        username: str | None = None,
        *,
        manager_id: uuid.UUID,
) -> schemas.TaskProductivityResponse | None:
    """
    Tempo total registrado e tempo produtivo de uma task no dia civil de
    `target_date` (fuso do Dashboard).

    - Retorna `None` se a task não existir ou não pertencer ao gestor.
    - `productive_seconds` soma apenas atividades com `scope == "in_scope"` e
      `is_idle == False`.
    """
    task = (
        db.query(models.Task)
          .filter(
              models.Task.id == task_id,
              models.Task.manager_id == manager_id,
          )
          .first()
    )
    if task is None:
        return None

    day_start, day_end = local_day_bounds_utc(target_date)

    query = (
        db.query(
            models.ActivityLog.duration_seconds,
            models.ActivityLog.scope,
            models.ActivityLog.is_idle,
        )
        .join(models.User, models.User.id == models.ActivityLog.user_id)
        .filter(
            models.ActivityLog.task_id == task.id,
            models.User.manager_id == manager_id,
            models.ActivityLog.captured_at >= day_start,
            models.ActivityLog.captured_at < day_end,
        )
    )

    if username:
        query = query.filter(models.User.username == username)

    registered_seconds = 0
    productive_seconds = 0

    for duration, scope, is_idle in query.all():
        secs = int(duration or 0)
        registered_seconds += secs
        if scope == models.ActivityScope.IN_SCOPE.value and not is_idle:
            productive_seconds += secs

    return schemas.TaskProductivityResponse(
        task_id=task.id,
        title=task.title,
        registered_seconds=registered_seconds,
        productive_seconds=productive_seconds,
    )


def get_task_timeline(
        db: Session,
        task_id: uuid.UUID,
        target_date: date,
        username: str | None = None,
        *,
        manager_id: uuid.UUID,
) -> schemas.TaskTimelineResponse | None:
    """
    Lista cronológica de eventos vinculados a uma task no dia civil de
    `target_date` (fuso do Dashboard).

    - Retorna `None` se a task não existir ou não pertencer ao gestor.
    - Timestamps retornados no fuso `America/Sao_Paulo`.
    """
    task = (
        db.query(models.Task)
          .filter(
              models.Task.id == task_id,
              models.Task.manager_id == manager_id,
          )
          .first()
    )
    if task is None:
        return None

    day_start, day_end = local_day_bounds_utc(target_date)

    query = (
        db.query(models.ActivityLog, models.User.username)
        .join(models.User, models.User.id == models.ActivityLog.user_id)
        .filter(
            models.ActivityLog.task_id == task.id,
            models.User.manager_id == manager_id,
            models.ActivityLog.captured_at >= day_start,
            models.ActivityLog.captured_at < day_end,
        )
    )

    if username:
        query = query.filter(models.User.username == username)

    rows = query.order_by(
        models.ActivityLog.captured_at.asc(),
        models.ActivityLog.id.asc(),
    ).all()

    return schemas.TaskTimelineResponse(
        task_id=task.id,
        events=[
            schemas.TaskTimelineEventOut(
                id=log.id,
                username=uname,
                process_name=log.process_name,
                window_title=log.window_title,
                captured_at=_as_utc(log.captured_at).astimezone(DASHBOARD_TZ),
                duration_seconds=int(log.duration_seconds or 0),
                is_idle=bool(log.is_idle),
            )
            for log, uname in rows
        ],
    )


def get_agents_status(
        db: Session,
        username: str | None = None,
        *,
        manager_id: uuid.UUID,
) -> schemas.AgentStatusResponse:
    """
    Status de comunicação por máquina (BE-10), baseado em `received_at`
    (instante real de recebimento no servidor) e separado de inatividade.
    """
    now = datetime.now(timezone.utc)

    team_query = (
        db.query(models.User)
          .filter(models.User.manager_id == manager_id)
          .order_by(models.User.username)
    )
    if username:
        team_query = team_query.filter(models.User.username == username)

    users = team_query.all()
    if not users:
        return schemas.AgentStatusResponse(agents=[])

    user_by_id = {u.id: u for u in users}
    rows = (
        db.query(
            models.ActivityLog.user_id,
            models.ActivityLog.hostname,
            func.max(models.ActivityLog.received_at).label("last_received_at"),
        )
        .filter(models.ActivityLog.user_id.in_(list(user_by_id.keys())))
        .group_by(models.ActivityLog.user_id, models.ActivityLog.hostname)
        .all()
    )

    agents_map: dict[tuple[str, str], schemas.AgentStatusOut] = {}

    for user_id, hostname, last_received in rows:
        user = user_by_id[user_id]
        received_utc = _as_utc(last_received) if last_received is not None else None
        if received_utc is None:
            conn_status = schemas.AgentConnectionStatus.unknown
            last_local = None
        else:
            age = max(0, int((now - received_utc).total_seconds()))
            conn_status = (
                schemas.AgentConnectionStatus.offline
                if age > OFFLINE_AFTER_SECONDS
                else schemas.AgentConnectionStatus.online
            )
            last_local = received_utc.astimezone(DASHBOARD_TZ)

        agents_map[(user.username, hostname)] = schemas.AgentStatusOut(
            username=user.username,
            hostname=hostname,
            last_record_at=last_local,
            connection_status=conn_status,
        )

    for user in users:
        has_entry = any(uname == user.username for uname, _ in agents_map)
        if not has_entry and user.machine_name:
            agents_map[(user.username, user.machine_name)] = schemas.AgentStatusOut(
                username=user.username,
                hostname=user.machine_name,
                last_record_at=None,
                connection_status=schemas.AgentConnectionStatus.unknown,
            )

    ordered = [
        agents_map[key]
        for key in sorted(agents_map.keys(), key=lambda k: (k[0], k[1]))
    ]
    return schemas.AgentStatusResponse(agents=ordered)


def get_settings(db: Session) -> models.SystemSettings:
    settings = db.query(models.SystemSettings).first()

    if not settings:
        settings = models.SystemSettings(singleton_key=1)
        db.add(settings)
        try:
            db.commit()
            db.refresh(settings)
        except IntegrityError:
            db.rollback()
            settings = db.query(models.SystemSettings).first()

    return settings


def update_settings(
        db: Session,
        update: schemas.SystemSettingsUpdate
) -> models.SystemSettings:
    settings = get_settings(db)
    settings.capture_interval_seconds = update.capture_interval_seconds
    settings.idle_timeout_seconds = update.idle_timeout_seconds

    db.commit()
    db.refresh(settings)

    return settings
