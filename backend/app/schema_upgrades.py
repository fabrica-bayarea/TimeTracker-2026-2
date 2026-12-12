"""
Ajustes de schema para bancos já existentes

`Base.metadata.create_all` só cria tabelas que faltam, mas não adiciona colunas
novas a tabelas antigas. Enquanto o projeto não usar migrações versionadas
(Alembic), as colunas adicionadas depois da primeira versão entram aqui


Cada ajuste é idempotente e roda a cada inicialização
"""

import logging

from sqlalchemy import DateTime, Uuid, inspect, text
from sqlalchemy.engine import Engine

from .models import ACTIVITY_CAPTURE_INDEX, ACTIVITY_DEDUP_INDEX
from .utils import generate_association_code

logger = logging.getLogger(__name__)


def _add_users_manager_id(engine: Engine) -> None:
    """users.manager_id: gestor responsável pelo colaborador (equipe)"""
    inspector = inspect(engine)

    if "users" not in inspector.get_table_names():
        return

    if "manager_id" in {c["name"] for c in inspector.get_columns("users")}:
        return

    uuid_type = Uuid().compile(dialect=engine.dialect)

    with engine.begin() as conn:
        conn.execute(text(
            f"ALTER TABLE users ADD COLUMN manager_id {uuid_type} "
            "REFERENCES managers (id)"
        ))
        conn.execute(text(
            "CREATE INDEX IF NOT EXISTS ix_users_manager_id "
            "ON users (manager_id)"
        ))


def _add_managers_association_code(engine: Engine) -> None:
    """
    managers.association_code: código de 6 dígitos da equipe. Adiciona a
    coluna, gera um código único para os gestores já existentes e só então
    cria o índice único
    """
    inspector = inspect(engine)

    if "managers" not in inspector.get_table_names():
        return

    columns = {c["name"] for c in inspector.get_columns("managers")}

    with engine.begin() as conn:
        if "association_code" not in columns:
            conn.execute(text(
                "ALTER TABLE managers ADD COLUMN association_code VARCHAR(6)"
            ))

        rows = conn.execute(text(
            "SELECT id FROM managers WHERE association_code IS NULL"
        )).fetchall()

        if rows:
            used = {
                code for (code,) in conn.execute(text(
                    "SELECT association_code FROM managers "
                    "WHERE association_code IS NOT NULL"
                ))
            }

            for (manager_id,) in rows:
                code = generate_association_code()

                while code in used:
                    code = generate_association_code()

                used.add(code)
                conn.execute(
                    text("UPDATE managers SET association_code = :code "
                         "WHERE id = :id"),
                    {"code": code, "id": manager_id},
                )

        conn.execute(text(
            "CREATE UNIQUE INDEX IF NOT EXISTS ix_managers_association_code "
            "ON managers (association_code)"
        ))


def _add_users_machine_name(engine: Engine) -> None:
    """users.machine_name: nome da máquina informado pelo Agente"""
    inspector = inspect(engine)

    if "users" not in inspector.get_table_names():
        return

    columns = {c["name"] for c in inspector.get_columns("users")}

    if "machine_name" in columns:
        return

    with engine.begin() as conn:
        conn.execute(text(
            "ALTER TABLE users ADD COLUMN machine_name VARCHAR(150)"
        ))


def _add_activity_logs_sync_columns(engine: Engine) -> None:
    """
    activity_logs.task_id/scope/started_at/ended_at e o índice único de
    deduplicação usados por `POST /activities/sync`. As linhas antigas ficam
    com NULL nas colunas novas e, por isso, nunca colidem no índice único
    """
    inspector = inspect(engine)

    if "activity_logs" not in inspector.get_table_names():
        return

    columns = {c["name"] for c in inspector.get_columns("activity_logs")}
    uuid_type = Uuid().compile(dialect=engine.dialect)
    datetime_type = DateTime(timezone=True).compile(dialect=engine.dialect)

    with engine.begin() as conn:
        if "task_id" not in columns:
            conn.execute(text(
                f"ALTER TABLE activity_logs ADD COLUMN task_id {uuid_type} "
                "REFERENCES tasks (id) ON DELETE SET NULL"
            ))

        if "scope" not in columns:
            conn.execute(text(
                "ALTER TABLE activity_logs ADD COLUMN scope VARCHAR(20)"
            ))

        for name in ("started_at", "ended_at"):
            if name not in columns:
                conn.execute(text(
                    f"ALTER TABLE activity_logs ADD COLUMN {name} "
                    f"{datetime_type}"
                ))

        conn.execute(text(
            "CREATE INDEX IF NOT EXISTS ix_activity_task "
            "ON activity_logs (task_id)"
        ))
        conn.execute(text(
            f"CREATE UNIQUE INDEX IF NOT EXISTS {ACTIVITY_DEDUP_INDEX} "
            "ON activity_logs (user_id, hostname, process_name, started_at)"
        ))


def _add_activity_logs_capture_index(engine: Engine) -> None:
    """
    Índice único que impede gravar duas vezes a mesma leitura reenviada pelo
    Agente. Se o banco já tiver leituras duplicadas, o índice NÃO é criado
    (nada é apagado) e fica um aviso: a deduplicação na aplicação continua
    valendo para as novas leituras, e as duplicatas antigas precisam ser
    revisadas por quem administra o banco
    """
    inspector = inspect(engine)

    if "activity_logs" not in inspector.get_table_names():
        return

    needed = {"user_id", "hostname", "process_name", "captured_at",
              "started_at"}

    if not needed <= {c["name"] for c in inspector.get_columns("activity_logs")}:
        return

    if ACTIVITY_CAPTURE_INDEX in {
        i["name"] for i in inspector.get_indexes("activity_logs")
    }:
        return

    with engine.begin() as conn:
        duplicated = conn.execute(text(
            "SELECT COUNT(*) FROM ("
            "SELECT 1 FROM activity_logs WHERE started_at IS NULL "
            "GROUP BY user_id, hostname, process_name, captured_at "
            "HAVING COUNT(*) > 1) AS d"
        )).scalar()

        if duplicated:
            logger.warning(
                "Índice %s não criado: %d leituras de activity_logs estão "
                "duplicadas (mesmo colaborador, máquina, processo e "
                "captured_at). Remova as duplicatas e reinicie a API.",
                ACTIVITY_CAPTURE_INDEX, duplicated,
            )

            return

        conn.execute(text(
            f"CREATE UNIQUE INDEX IF NOT EXISTS {ACTIVITY_CAPTURE_INDEX} "
            "ON activity_logs (user_id, hostname, process_name, captured_at) "
            "WHERE started_at IS NULL"
        ))


def _add_activity_logs_received_at(engine: Engine) -> None:
    """activity_logs.received_at: instante real de recebimento no servidor"""
    inspector = inspect(engine)

    if "activity_logs" not in inspector.get_table_names():
        return

    columns = {c["name"] for c in inspector.get_columns("activity_logs")}
    if "received_at" in columns:
        return

    datetime_type = DateTime(timezone=True).compile(dialect=engine.dialect)

    with engine.begin() as conn:
        conn.execute(text(
            f"ALTER TABLE activity_logs ADD COLUMN received_at {datetime_type}"
        ))
        if "captured_at" in columns:
            conn.execute(text(
                "UPDATE activity_logs SET received_at = captured_at "
                "WHERE received_at IS NULL"
            ))


def _add_system_settings_singleton(engine: Engine) -> None:
    """system_settings.singleton_key: garante fisicamente linha única"""
    inspector = inspect(engine)

    if "system_settings" not in inspector.get_table_names():
        return

    columns = {c["name"] for c in inspector.get_columns("system_settings")}

    with engine.begin() as conn:
        if "singleton_key" not in columns:
            conn.execute(text(
                "ALTER TABLE system_settings "
                "ADD COLUMN singleton_key INTEGER DEFAULT 1"
            ))

        rows = conn.execute(text(
            "SELECT id FROM system_settings ORDER BY updated_at DESC, id DESC"
        )).fetchall()
        if len(rows) > 1:
            keep_id = rows[0][0]
            conn.execute(
                text("DELETE FROM system_settings WHERE id != :keep_id"),
                {"keep_id": keep_id},
            )

        conn.execute(text(
            "UPDATE system_settings SET singleton_key = 1 "
            "WHERE singleton_key IS NULL OR singleton_key != 1"
        ))
        conn.execute(text(
            "CREATE UNIQUE INDEX IF NOT EXISTS uq_system_settings_singleton_key "
            "ON system_settings (singleton_key)"
        ))


def apply_schema_upgrades(engine: Engine) -> None:
    """Chame depois de `Base.metadata.create_all`"""
    _add_users_manager_id(engine)
    _add_users_machine_name(engine)
    _add_managers_association_code(engine)
    _add_activity_logs_sync_columns(engine)
    _add_activity_logs_capture_index(engine)
    _add_activity_logs_received_at(engine)
    _add_system_settings_singleton(engine)
