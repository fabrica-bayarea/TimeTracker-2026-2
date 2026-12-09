import csv
import io
import itertools
import re
import uuid
import zlib
from datetime import date, datetime, timedelta, timezone

import pytest
from fastapi import status

from app import crud, models, security
from app.utils import DASHBOARD_TIMEZONE, local_day_bounds_utc, sanitize_csv_cell

from .conftest import MANAGER_PASSWORD

DAY = date(2026, 11, 20)
DAY_STR = DAY.isoformat()
# 13:00 UTC == 10:00 em São Paulo (UTC-3)
NOON = datetime(2026, 11, 20, 13, 0, 0, tzinfo=timezone.utc)

TASKS_SUMMARY = "/dashboard/tasks-summary"
ATTENDANCE = "/dashboard/attendance"
NEW_ROUTES = [TASKS_SUMMARY, ATTENDANCE]


# Fixtures e helpers
@pytest.fixture()
def manager_id(registered_manager):
    return uuid.UUID(registered_manager["id"])


@pytest.fixture()
def other_manager(client, registered_manager):
    created = client.post(
        "/auth/register",
        json={"email": "outro.gestor@example.com",
              "password": MANAGER_PASSWORD},
    ).json()
    token = client.post(
        "/auth/login",
        json={"email": "outro.gestor@example.com",
              "password": MANAGER_PASSWORD},
    ).json()["access_token"]

    return {
        "id": uuid.UUID(created["id"]),
        "headers": {"Authorization": f"Bearer {token}"},
    }


def _user(db, username, manager_id):
    user = models.User(username=username, manager_id=manager_id)

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


def _task(db, manager_id, title="Task", assigned=()):
    task = models.Task(manager_id=manager_id, title=title)

    db.add(task)
    db.flush()

    for user in assigned:
        db.execute(models.task_assignments.insert().values(
            task_id=task.id, user_id=user.id
        ))

    db.commit()
    db.refresh(task)

    return task


@pytest.fixture()
def team(db, manager_id):
    return {n: _user(db, n, manager_id) for n in ("ana", "bruno", "carla")}


@pytest.fixture()
def other_team(db, other_manager):
    return {n: _user(db, n, other_manager["id"]) for n in ("diego", "elisa")}


# Uma leitura repetida (mesmo colaborador, máquina, processo e horário) é
# recusada pelo banco; cada chamada de `_log` usa uma máquina diferente
_hosts = itertools.count(1)


def _log(db, user, at=NOON, duration=60, task=None, scope=None,
         process="code.exe", category=None):
    row = models.ActivityLog(
        user_id=user.id,
        hostname=f"PC-{next(_hosts)}",
        process_name=process,
        duration_seconds=duration,
        captured_at=at,
        task_id=task.id if task else None,
        scope=scope,
        category_id=category.id if category else None,
    )

    db.add(row)
    db.commit()

    return row


def _agent(user) -> dict:
    return {"Authorization": f"Bearer {security.create_agent_token(user.id)}"}


def _get(client, path, headers, **params):
    params.setdefault("date", DAY_STR)

    return client.get(path, params=params, headers=headers)


def _by_title(body) -> dict:
    return {t["title"]: t for t in body["tasks"]}


UUID_RE = re.compile(r"^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$", re.I)
GENERAL_TITLE = "Sem Task / Atividades Gerais"


def assert_valid_task_summary(body):
    """
    Espelha `validTaskSummary` (FrontEnd/src/shared/api/validators.js): chaves
    estritas, task_id UUID ou nulo, título não vazio de até 200 caracteres,
    total inteiro >= 0, colaboradores {id, username, full_name?} e unicidade
    """
    assert set(body) == {"date", "timezone", "tasks"}
    assert body["timezone"] == "America/Sao_Paulo"
    assert re.fullmatch(r"\d{4}-\d{2}-\d{2}", body["date"])

    keys = set()

    for task in body["tasks"]:
        assert set(task) == {"task_id", "title", "total_seconds",
                             "collaborators"}
        assert task["task_id"] is None or UUID_RE.match(task["task_id"])
        assert isinstance(task["title"], str)
        assert 0 < len(task["title"].strip()) <= 200
        assert type(task["total_seconds"]) is int
        assert task["total_seconds"] >= 0

        ids = set()

        for person in task["collaborators"]:
            assert set(person) <= {"id", "username", "full_name"}
            assert UUID_RE.match(person["id"])
            assert person["username"].strip()
            assert person.get("full_name") is None or isinstance(
                person["full_name"], str
            )
            ids.add(person["id"])

        assert len(ids) == len(task["collaborators"])

        key = task["task_id"] or "unassigned"

        assert key not in keys
        keys.add(key)


# POST /activities/ persiste task_id
def test_leitura_persiste_task_atribuida_ao_colaborador(
    client, db, manager_id, team
):
    task = _task(db, manager_id, assigned=[team["ana"]])

    response = client.post(
        "/activities/",
        json={"hostname": "PC", "process_name": "code.exe",
              "task_id": str(task.id)},
        headers=_agent(team["ana"]),
    )

    assert response.status_code == status.HTTP_201_CREATED
    assert response.json()["task_id"] == str(task.id)
    assert db.query(models.ActivityLog).one().task_id == task.id


@pytest.mark.parametrize("case", [
    "nao_atribuida", "outro_gestor", "inexistente", "sem_task",
])
def test_leitura_sem_task_valida_e_gravada_sem_vinculo(
    client, db, manager_id, other_manager, team, case
):
    own_unassigned = _task(db, manager_id, "minha", assigned=[team["bruno"]])
    foreign = _task(db, other_manager["id"], "alheia", assigned=[team["ana"]])
    task_id = {
        "nao_atribuida": own_unassigned.id,
        "outro_gestor": foreign.id,
        "inexistente": uuid.uuid4(),
        "sem_task": None,
    }[case]
    body = {"hostname": "PC", "process_name": "code.exe"}

    if task_id:
        body["task_id"] = str(task_id)

    response = client.post(
        "/activities/", json=body, headers=_agent(team["ana"])
    )

    # A leitura não é perdida; só fica sem vínculo
    assert response.status_code == status.HTTP_201_CREATED
    assert response.json()["task_id"] is None
    assert db.query(models.ActivityLog).one().task_id is None


def test_colaborador_sem_gestor_nao_vincula_task(db, manager_id):
    # Pela API ele nem passa da autenticação (401); a guarda protege o
    # caminho direto, onde `Task.manager_id == None` nunca deve casar
    orphan = _user(db, "sem-gestor", None)
    task = _task(db, manager_id, assigned=[orphan])

    assert crud._assigned_task_id(db, task.id, orphan) is None


def test_task_id_malformado_retorna_422(client, db, team):
    response = client.post(
        "/activities/",
        json={"hostname": "PC", "process_name": "x", "task_id": "123"},
        headers=_agent(team["ana"]),
    )

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT


# Excluir task preserva o histórico
def test_excluir_task_preserva_atividades_e_zera_o_vinculo(
    client, db, auth_headers, manager_id, team
):
    task = _task(db, manager_id, "Apagar", assigned=[team["ana"]])

    _log(db, team["ana"], task=task)
    _log(db, team["ana"], task=task, process="chrome.exe")

    response = client.delete(f"/tasks/{task.id}", headers=auth_headers)

    assert response.status_code == status.HTTP_204_NO_CONTENT

    db.expire_all()
    rows = db.query(models.ActivityLog).all()

    assert len(rows) == 2
    assert {r.task_id for r in rows} == {None}

    # O tempo histórico não some: passa para a linha de atividade geral
    body = _get(client, TASKS_SUMMARY, auth_headers).json()

    assert_valid_task_summary(body)
    assert [(t["task_id"], t["total_seconds"]) for t in body["tasks"]] == [
        (None, 120)
    ]


def test_excluir_task_nao_mexe_nas_atividades_de_outras_tasks(
    client, db, auth_headers, manager_id, team
):
    gone = _task(db, manager_id, "gone")
    kept = _task(db, manager_id, "kept")

    _log(db, team["ana"], task=gone)
    _log(db, team["ana"], task=kept)

    client.delete(f"/tasks/{gone.id}", headers=auth_headers)

    db.expire_all()

    assert {r.task_id for r in db.query(models.ActivityLog)} == {None, kept.id}


# Autenticação e validação das rotas novas
@pytest.mark.parametrize("path", NEW_ROUTES)
def test_sem_token_retorna_401(client, path):
    response = client.get(path, params={"date": DAY_STR})

    assert response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.parametrize("path", NEW_ROUTES)
@pytest.mark.parametrize("header", ["Bearer lixo", "Basic abc", "Bearer "])
def test_token_invalido_retorna_401(client, path, header):
    response = client.get(
        path, params={"date": DAY_STR}, headers={"Authorization": header}
    )

    assert response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.parametrize("path", NEW_ROUTES)
def test_token_de_agente_retorna_401(client, db, manager_id, team, path):
    response = _get(client, path, _agent(team["ana"]))

    assert response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.parametrize("path", NEW_ROUTES)
@pytest.mark.parametrize("params", [{}, {"date": "20/11/2026"},
                                    {"date": "2026-13-40"}])
def test_data_ausente_ou_invalida_retorna_422(
    client, auth_headers, path, params
):
    response = client.get(path, params=params, headers=auth_headers)

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT


def test_task_id_malformado_no_filtro_retorna_422(client, auth_headers):
    response = _get(client, TASKS_SUMMARY, auth_headers, task_id="x")

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT


# GET /dashboard/tasks-summary
def test_tasks_summary_contrato_e_dia_vazio(client, auth_headers):
    response = _get(client, TASKS_SUMMARY, auth_headers)

    assert response.status_code == status.HTTP_200_OK
    assert response.json() == {
        "date": DAY_STR, "timezone": DASHBOARD_TIMEZONE, "tasks": [],
    }
    assert_valid_task_summary(response.json())


def test_tasks_summary_soma_por_task_e_lista_quem_registrou(
    client, db, auth_headers, manager_id, team
):
    team["ana"].full_name = "Ana Souza"
    db.commit()

    review = _task(db, manager_id, "Review")
    deploy = _task(db, manager_id, "Deploy")

    _log(db, team["ana"], duration=100, task=review, scope="in_scope")
    _log(db, team["ana"], duration=50, task=review, scope="out_of_scope")
    _log(db, team["bruno"], duration=30, task=review)
    _log(db, team["ana"], duration=500, task=deploy)

    body = _get(client, TASKS_SUMMARY, auth_headers).json()

    assert_valid_task_summary(body)

    # Sem ranking: ordem alfabética, não por tempo
    assert [t["title"] for t in body["tasks"]] == ["Deploy", "Review"]

    rev = _by_title(body)["Review"]

    assert rev["task_id"] == str(review.id)
    assert rev["total_seconds"] == 180
    assert rev["collaborators"] == [
        {"id": str(team["ana"].id), "username": "ana",
         "full_name": "Ana Souza"},
        {"id": str(team["bruno"].id), "username": "bruno",
         "full_name": None},
    ]
    assert _by_title(body)["Deploy"]["collaborators"][0]["username"] == "ana"


def test_tasks_summary_nao_expoe_campos_alem_do_contrato(
    client, db, auth_headers, manager_id, team
):
    # O Dashboard rejeita a resposta inteira se houver campo extra
    task = _task(db, manager_id, "Legado")

    _log(db, team["ana"], duration=40, task=task, scope="in_scope")

    entry = _get(client, TASKS_SUMMARY, auth_headers).json()["tasks"][0]

    assert set(entry) == {"task_id", "title", "total_seconds",
                          "collaborators"}
    assert set(entry["collaborators"][0]) == {"id", "username", "full_name"}


def test_tasks_summary_agrupa_atividade_sem_task_em_linha_propria(
    client, db, auth_headers, manager_id, team
):
    task = _task(db, manager_id, "Com task")

    _log(db, team["ana"], duration=70, task=task)
    _log(db, team["ana"], duration=25, task=None)
    _log(db, team["bruno"], duration=5, task=None)

    body = _get(client, TASKS_SUMMARY, auth_headers).json()

    assert_valid_task_summary(body)

    # A linha geral vem por último, com título fixo e quem registrou
    assert [(t["task_id"], t["title"], t["total_seconds"])
            for t in body["tasks"]] == [
        (str(task.id), "Com task", 70),
        (None, GENERAL_TITLE, 30),
    ]
    assert [c["username"] for c in body["tasks"][1]["collaborators"]] == [
        "ana", "bruno",
    ]


def test_tasks_summary_so_atividade_sem_task(
    client, db, auth_headers, team
):
    _log(db, team["ana"], duration=15)

    body = _get(client, TASKS_SUMMARY, auth_headers).json()

    assert_valid_task_summary(body)
    assert [(t["task_id"], t["total_seconds"]) for t in body["tasks"]] == [
        (None, 15)
    ]


def test_tasks_summary_ordem_alfabetica_sem_ranking(
    client, db, auth_headers, manager_id, team
):
    for title, seconds in (("beta", 1), ("Alfa", 9999), ("charlie", 500)):
        _log(db, team["ana"], duration=seconds,
             task=_task(db, manager_id, title))

    _log(db, team["ana"], duration=100000)

    titles = [t["title"] for t in
              _get(client, TASKS_SUMMARY, auth_headers).json()["tasks"]]

    assert titles == ["Alfa", "beta", "charlie", GENERAL_TITLE]


def test_tasks_summary_filtra_por_colaborador(
    client, db, auth_headers, manager_id, team
):
    task = _task(db, manager_id, "T")

    _log(db, team["ana"], duration=10, task=task)
    _log(db, team["bruno"], duration=20, task=task)
    _log(db, team["ana"], duration=3)
    _log(db, team["bruno"], duration=4)

    body = _get(client, TASKS_SUMMARY, auth_headers, username="bruno").json()

    assert_valid_task_summary(body)
    assert [(t["title"], t["total_seconds"]) for t in body["tasks"]] == [
        ("T", 20), (GENERAL_TITLE, 4),
    ]
    assert all([c["username"] for c in t["collaborators"]] == ["bruno"]
               for t in body["tasks"])


def test_tasks_summary_filtra_por_task(
    client, db, auth_headers, manager_id, team
):
    a, b = _task(db, manager_id, "A"), _task(db, manager_id, "B")

    _log(db, team["ana"], duration=10, task=a)
    _log(db, team["ana"], duration=20, task=b)
    _log(db, team["ana"], duration=99)

    body = _get(client, TASKS_SUMMARY, auth_headers, task_id=str(b.id)).json()

    # Filtrar por task também tira a linha de atividade geral
    assert [t["title"] for t in body["tasks"]] == ["B"]

    both = _get(client, TASKS_SUMMARY, auth_headers,
                task_id=str(a.id), username="bruno").json()

    assert both["tasks"] == []


def test_tasks_summary_filtra_por_data(
    client, db, auth_headers, manager_id, team
):
    task = _task(db, manager_id, "T")

    _log(db, team["ana"], at=NOON, duration=10, task=task)
    _log(db, team["ana"], at=NOON + timedelta(days=1), duration=99, task=task)

    body = _get(client, TASKS_SUMMARY, auth_headers).json()

    assert body["tasks"][0]["total_seconds"] == 10


@pytest.mark.parametrize("at, expected_day", [
    # 02:59:59Z == 23:59:59 do dia 19 em São Paulo
    (datetime(2026, 11, 20, 2, 59, 59, tzinfo=timezone.utc), "2026-11-19"),
    # 03:00:00Z == 00:00:00 do dia 20
    (datetime(2026, 11, 20, 3, 0, 0, tzinfo=timezone.utc), "2026-11-20"),
    # 02:59:59Z do dia 21 == 23:59:59 do dia 20
    (datetime(2026, 11, 21, 2, 59, 59, tzinfo=timezone.utc), "2026-11-20"),
    # 03:00Z do dia 21 == 00:00 do dia 21
    (datetime(2026, 11, 21, 3, 0, 0, tzinfo=timezone.utc), "2026-11-21"),
], ids=["fim-do-dia-19", "inicio-do-dia-20", "fim-do-dia-20",
        "inicio-do-dia-21"])
def test_dia_civil_usa_o_fuso_de_sao_paulo(
    client, db, auth_headers, manager_id, team, at, expected_day
):
    task = _task(db, manager_id, "T")

    _log(db, team["ana"], at=at, duration=10, task=task)

    for day in ("2026-11-19", "2026-11-20", "2026-11-21"):
        tasks = _get(client, TASKS_SUMMARY, auth_headers, date=day).json()
        attendance = _get(client, ATTENDANCE, auth_headers, date=day).json()
        first = next(u for u in attendance["users"] if u["username"] == "ana")

        assert bool(tasks["tasks"]) == (day == expected_day), day
        assert (first["first_activity_at"] is not None) == (
            day == expected_day
        ), day


def test_limites_do_dia_em_utc():
    start, end = local_day_bounds_utc(DAY)

    assert start == datetime(2026, 11, 20, 3, 0, tzinfo=timezone.utc)
    assert end == datetime(2026, 11, 21, 3, 0, tzinfo=timezone.utc)


# Isolamento entre gestores
def test_tasks_summary_nao_mostra_dados_de_outro_gestor(
    client, db, auth_headers, other_manager, manager_id, team, other_team
):
    mine = _task(db, manager_id, "Minha")
    theirs = _task(db, other_manager["id"], "Deles")

    _log(db, team["ana"], duration=10, task=mine)
    _log(db, other_team["diego"], duration=77, task=theirs)

    a = _get(client, TASKS_SUMMARY, auth_headers).json()
    b = _get(client, TASKS_SUMMARY, other_manager["headers"]).json()

    assert [t["title"] for t in a["tasks"]] == ["Minha"]
    assert [t["title"] for t in b["tasks"]] == ["Deles"]


def test_tasks_summary_ignora_vinculo_cruzado_entre_gestores(
    client, db, auth_headers, other_manager, manager_id, team, other_team
):
    """
    Dados inconsistentes (colaborador de um gestor com task de outro) não
    aparecem para nenhum dos dois
    """
    mine = _task(db, manager_id, "Minha")
    theirs = _task(db, other_manager["id"], "Deles")

    _log(db, team["ana"], duration=11, task=theirs)
    _log(db, other_team["diego"], duration=22, task=mine)

    assert _get(client, TASKS_SUMMARY, auth_headers).json()["tasks"] == []
    assert _get(
        client, TASKS_SUMMARY, other_manager["headers"]
    ).json()["tasks"] == []


def test_tasks_summary_com_filtros_de_outra_equipe_vem_vazio(
    client, db, auth_headers, other_manager, manager_id, team, other_team
):
    theirs = _task(db, other_manager["id"], "Deles")

    _log(db, other_team["diego"], duration=5, task=theirs)

    by_user = _get(client, TASKS_SUMMARY, auth_headers, username="diego")
    by_task = _get(client, TASKS_SUMMARY, auth_headers,
                   task_id=str(theirs.id))

    assert by_user.status_code == by_task.status_code == 200
    assert by_user.json()["tasks"] == by_task.json()["tasks"] == []


def test_tasks_summary_nao_inclui_colaborador_sem_gestor(
    client, db, auth_headers, manager_id
):
    orphan = _user(db, "sem-gestor", None)
    task = _task(db, manager_id, "T")

    _log(db, orphan, duration=5, task=task)

    assert _get(client, TASKS_SUMMARY, auth_headers).json()["tasks"] == []


# GET /dashboard/attendance
def test_attendance_primeiro_e_ultimo_registro_no_fuso_de_sao_paulo(
    client, db, auth_headers, team
):
    for hour, minute in ((13, 0), (11, 30), (21, 45)):
        _log(db, team["ana"],
             at=datetime(2026, 11, 20, hour, minute, tzinfo=timezone.utc))

    _log(db, team["bruno"], at=NOON)

    body = _get(client, ATTENDANCE, auth_headers).json()

    assert body["date"] == DAY_STR
    assert body["timezone"] == DASHBOARD_TIMEZONE
    assert set(body) == {"date", "timezone", "as_of", "users"}

    users = {u["username"]: u for u in body["users"]}

    assert set(users["ana"]) == {
        "username", "first_activity_at", "last_activity_at",
    }
    assert users["ana"]["first_activity_at"] == "2026-11-20T08:30:00-03:00"
    assert users["ana"]["last_activity_at"] == "2026-11-20T18:45:00-03:00"
    assert users["bruno"]["first_activity_at"] == (
        users["bruno"]["last_activity_at"]
    ) == "2026-11-20T10:00:00-03:00"


def test_attendance_lista_toda_a_equipe_com_nulo_para_quem_nao_registrou(
    client, db, auth_headers, team, other_team
):
    _log(db, team["bruno"])
    _log(db, other_team["diego"])

    body = _get(client, ATTENDANCE, auth_headers).json()

    assert [u["username"] for u in body["users"]] == ["ana", "bruno", "carla"]

    users = {u["username"]: u for u in body["users"]}

    assert users["ana"]["first_activity_at"] is None
    assert users["ana"]["last_activity_at"] is None
    assert users["carla"]["first_activity_at"] is None
    assert users["bruno"]["first_activity_at"] is not None


def test_attendance_so_considera_o_dia_pedido(
    client, db, auth_headers, team
):
    _log(db, team["ana"], at=NOON - timedelta(days=1))
    _log(db, team["ana"], at=NOON)
    _log(db, team["ana"], at=NOON + timedelta(days=1))

    ana = next(
        u for u in _get(client, ATTENDANCE, auth_headers).json()["users"]
        if u["username"] == "ana"
    )

    assert ana["first_activity_at"] == ana["last_activity_at"]
    assert ana["first_activity_at"].startswith("2026-11-20T10:00")


def test_attendance_filtra_por_colaborador(client, db, auth_headers, team):
    _log(db, team["ana"])

    body = _get(client, ATTENDANCE, auth_headers, username="ana").json()

    assert [u["username"] for u in body["users"]] == ["ana"]


def test_attendance_de_colaborador_de_outro_gestor_vem_vazio(
    client, db, auth_headers, team, other_team
):
    _log(db, other_team["diego"])

    response = _get(client, ATTENDANCE, auth_headers, username="diego")

    assert response.status_code == status.HTTP_200_OK
    assert response.json()["users"] == []


def test_attendance_isola_equipes(
    client, db, auth_headers, other_manager, team, other_team
):
    orphan = _user(db, "sem-gestor", None)

    for user in (*team.values(), *other_team.values(), orphan):
        _log(db, user)

    mine = _get(client, ATTENDANCE, auth_headers).json()["users"]
    theirs = _get(client, ATTENDANCE, other_manager["headers"]).json()["users"]

    assert [u["username"] for u in mine] == ["ana", "bruno", "carla"]
    assert [u["username"] for u in theirs] == ["diego", "elisa"]


def test_attendance_as_of_e_o_instante_atual_no_fuso_do_dashboard(
    client, auth_headers
):
    before = datetime.now(timezone.utc)

    as_of = datetime.fromisoformat(
        _get(client, ATTENDANCE, auth_headers).json()["as_of"]
    )

    assert as_of.utcoffset() == timedelta(hours=-3)
    assert before - timedelta(seconds=5) <= as_of <= (
        datetime.now(timezone.utc) + timedelta(seconds=5)
    )


def test_attendance_sem_equipe_retorna_lista_vazia(client, auth_headers):
    assert _get(client, ATTENDANCE, auth_headers).json()["users"] == []


# Exportação CSV: neutraliza fórmulas
@pytest.mark.parametrize("value", [
    "=1+1", "+1", "-2", "@SUM(A1)", "\t=1", "\r=1",
    "=HYPERLINK(\"http://x\",\"y\")",
])
def test_sanitize_csv_cell_prefixa_texto_de_formula(value):
    assert sanitize_csv_cell(value) == "'" + value


@pytest.mark.parametrize("value", [
    "Desenvolvimento", "a=b", "x+y", "", " =1", 42, 0, -5, None,
])
def test_sanitize_csv_cell_preserva_o_restante(value):
    assert sanitize_csv_cell(value) == value


def _csv_rows(response) -> list[list[str]]:
    return list(csv.reader(io.StringIO(response.text, newline="")))


def test_csv_neutraliza_celulas_de_formula(
    client, db, auth_headers, manager_id, team
):
    evil = _user(db, "=cmd|' /C calc'!A0", manager_id)
    names = ["=SUM(1)", "+1", "-1", "@x", "Normal"]

    for index, name in enumerate(names):
        category = models.Category(name=name)

        db.add(category)
        db.flush()
        db.commit()
        _log(db, evil, process=f"app{index}.exe", duration=10 + index,
             category=category)

    response = client.get(
        "/dashboard/export/csv", params={"date": DAY_STR},
        headers=auth_headers,
    )

    assert response.status_code == status.HTTP_200_OK

    rows = _csv_rows(response)

    assert rows[0] == ["username", "category", "total_seconds"]

    body = rows[1:]

    assert {r[0] for r in body} == {"'=cmd|' /C calc'!A0"}
    assert {r[1] for r in body} == {"'=SUM(1)", "'+1", "'-1", "'@x", "Normal"}
    # Nenhuma célula de texto começa com caractere de fórmula
    assert not any(c.startswith(("=", "+", "-", "@")) for r in body
                   for c in r[:2])
    # Números intactos
    assert sorted(int(r[2]) for r in body) == [10, 11, 12, 13, 14]


def test_csv_nao_altera_conteudo_comum(client, db, auth_headers, team):
    _log(db, team["ana"], duration=90)

    rows = _csv_rows(client.get(
        "/dashboard/export/csv", params={"date": DAY_STR},
        headers=auth_headers,
    ))

    assert rows == [
        ["username", "category", "total_seconds"], ["ana", "Outros", "90"],
    ]


# Exportação PDF: título e conteúdo coerentes
def _pdf_text(content: bytes) -> str:
    chunks = []

    for raw in re.findall(rb"stream\r?\n(.*?)\r?\nendstream", content, re.S):
        try:
            chunks.append(zlib.decompress(raw).decode("latin-1"))
        except zlib.error:
            chunks.append(raw.decode("latin-1"))

    return "\n".join(chunks)


def _pdf(client, headers, **params):
    params.setdefault("date", DAY_STR)

    return client.get("/dashboard/export/pdf", params=params, headers=headers)


def test_pdf_tem_titulo_e_cabecalhos_alinhados_ao_conteudo(
    client, db, auth_headers, team
):
    _log(db, team["ana"], duration=5400)

    response = _pdf(client, auth_headers)

    assert response.status_code == status.HTTP_200_OK
    assert response.content.startswith(b"%PDF")

    text = _pdf_text(response.content)

    assert "Resumo diario por colaborador e categoria - 2026-11-20" in text
    assert "ana - total do dia: 1.50h" in text
    assert "Outros: 1.50h" in text
    assert "Relatorio de Produtividade" not in text


def test_pdf_de_dia_sem_registros_informa_que_esta_vazio(
    client, auth_headers
):
    text = _pdf_text(_pdf(client, auth_headers).content)

    assert "Nenhum registro para o dia informado." in text


def test_pdf_com_nome_fora_do_latin1_nao_derruba_a_exportacao(
    client, db, auth_headers, manager_id
):
    _log(db, _user(db, "日本語", manager_id), duration=60)

    response = _pdf(client, auth_headers)

    assert response.status_code == status.HTTP_200_OK
    assert response.content.startswith(b"%PDF")


def test_pdf_so_contem_a_equipe_do_gestor(
    client, db, auth_headers, team, other_team
):
    _log(db, team["ana"])
    _log(db, other_team["diego"])

    text = _pdf_text(_pdf(client, auth_headers).content)

    assert "ana" in text
    assert "diego" not in text


def test_openapi_documenta_as_rotas_novas(client):
    paths = client.get("/openapi.json").json()["paths"]

    for path in NEW_ROUTES:
        responses = paths[path]["get"]["responses"]

        assert {"200", "401", "422"} <= set(responses)
