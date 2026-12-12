import logging
import uuid
from datetime import date, datetime, timedelta, timezone

import pytest
from fastapi import status
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from zoneinfo import ZoneInfo

from app import crud, models, schemas, security
from app.schema_upgrades import apply_schema_upgrades
from app.utils import (
    DASHBOARD_TIMEZONE,
    MAX_CLOCK_SKEW_SECONDS,
    local_day_bounds_utc,
    resolve_business_timezone,
)

from .conftest import MANAGER_PASSWORD

POST = "/activities/"
REALTIME = "/activities/realtime"
SUMMARY = "/dashboard/summary"
T0 = datetime(2026, 11, 20, 13, 0, 0, tzinfo=timezone.utc)  # 10:00 em SP


# Fixtures e helpers
@pytest.fixture()
def manager(registered_manager):
    return registered_manager


@pytest.fixture()
def ana(db, manager):
    return _user(db, "ana", manager)


def _user(db, username, manager):
    user = models.User(username=username, manager_id=uuid.UUID(manager["id"]))

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


def _headers(user) -> dict:
    return {"Authorization": f"Bearer {security.create_agent_token(user.id)}"}


def _body(captured_at=T0, **extra) -> dict:
    body = {"hostname": "PC-ANA", "process_name": "code.exe",
            "duration_seconds": 60}

    if captured_at is not None:
        body["captured_at"] = (
            captured_at if isinstance(captured_at, str)
            else captured_at.isoformat()
        )

    return {**body, **extra}


def _post(client, user, **kwargs):
    return client.post(POST, json=_body(**kwargs), headers=_headers(user))


def _count(db) -> int:
    db.expire_all()

    return db.query(models.ActivityLog).count()


def _row(db, user, at, *, host="PC-ANA", process="code.exe", idle=False,
         duration=60):
    row = models.ActivityLog(
        user_id=user.id, hostname=host, process_name=process,
        duration_seconds=duration, is_idle=idle, captured_at=at,
    )

    db.add(row)
    db.commit()
    db.refresh(row)

    return row


def _ago(seconds: float) -> datetime:
    return datetime.now(timezone.utc) - timedelta(seconds=seconds)


def _realtime(client, headers) -> list[dict]:
    response = client.get(REALTIME, headers=headers)

    assert response.status_code == status.HTTP_200_OK

    return response.json()


# BE-06: reenvio de POST /activities/ é idempotente
def test_reenvio_devolve_o_registro_gravado_sem_duplicar(
    client, db, ana
):
    first = _post(client, ana)
    retry = _post(client, ana)

    assert first.status_code == status.HTTP_201_CREATED
    assert retry.status_code == status.HTTP_200_OK
    assert retry.json() == first.json()
    assert _count(db) == 1


def test_reenvio_nao_soma_a_duracao_no_resumo_diario(
    client, db, auth_headers, ana
):
    for _ in range(3):
        _post(client, ana)

    body = client.get(
        SUMMARY, params={"date": "2026-11-20"}, headers=auth_headers
    ).json()

    assert [(u["username"], u["total_seconds"]) for u in body["users"]] == [
        ("ana", 60)
    ]


def test_reenvio_com_conteudo_diferente_mantem_o_primeiro_registro(
    client, db, ana
):
    first = _post(client, ana, duration_seconds=60, is_idle=False)
    retry = _post(client, ana, duration_seconds=9999, is_idle=True)

    assert retry.status_code == status.HTTP_200_OK
    assert retry.json()["id"] == first.json()["id"]
    assert retry.json()["duration_seconds"] == 60
    assert db.query(models.ActivityLog).one().is_idle is False


@pytest.mark.parametrize("change", [
    {"process_name": "chrome.exe"},
    {"hostname": "OUTRA-MAQUINA"},
    {"captured_at": (T0 + timedelta(microseconds=1)).isoformat()},
], ids=["processo", "maquina", "instante"])
def test_chave_diferente_nao_e_reenvio(client, db, ana, change):
    _post(client, ana)

    response = _post(client, ana, **change)

    assert response.status_code == status.HTTP_201_CREATED
    assert _count(db) == 2


def test_mesmo_instante_em_outro_fuso_e_o_mesmo_evento(client, db, ana):
    _post(client, ana)

    response = _post(client, ana, captured_at="2026-11-20T10:00:00-03:00")

    assert response.status_code == status.HTTP_200_OK
    assert _count(db) == 1


def test_formato_do_agente_com_100ns_e_reconhecido_no_reenvio(
    client, db, ana
):
    # O Agente envia ticks de 100 ns ("O" do .NET): 7 casas decimais
    stamp = "2026-11-20T13:00:00.1234567Z"

    first = _post(client, ana, captured_at=stamp)
    retry = _post(client, ana, captured_at=stamp)

    assert first.status_code == status.HTTP_201_CREATED
    assert retry.status_code == status.HTTP_200_OK
    assert _count(db) == 1


def test_sem_captured_at_nao_ha_como_reconhecer_reenvio(client, db, ana):
    _post(client, ana, captured_at=None)
    _post(client, ana, captured_at=None)

    assert _count(db) == 2


def test_colaboradores_diferentes_com_a_mesma_chave_nao_colidem(
    client, db, manager, ana
):
    bruno = _user(db, "bruno", manager)

    assert _post(client, ana).status_code == status.HTTP_201_CREATED
    assert _post(client, bruno).status_code == status.HTTP_201_CREATED
    assert _count(db) == 2


def test_leitura_nao_colide_com_registro_sincronizado_de_mesmo_horario(
    client, db, ana
):
    # /activities/sync grava captured_at = ended_at; uma leitura avulsa no
    # mesmo instante é outro registro
    sync = client.post(
        "/activities/sync",
        json={"activities": [{
            "client_id": str(uuid.uuid4()), "hostname": "PC-ANA",
            "process_name": "code.exe", "scope": "in_scope",
            "started_at": (T0 - timedelta(seconds=30)).isoformat(),
            "ended_at": T0.isoformat(),
        }]},
        headers=_headers(ana),
    )

    assert sync.status_code == status.HTTP_200_OK
    assert _post(client, ana).status_code == status.HTTP_201_CREATED
    assert _count(db) == 2


def test_corrida_de_reenvios_nao_duplica_nem_falha(
    client, db, ana, monkeypatch
):
    """
    Outro reenvio grava a mesma leitura entre a consulta e o commit: o índice
    único barra e a chamada devolve o registro que ganhou a corrida
    """
    real = crud._find_capture
    calls = {"n": 0}

    def racy(session, *args):
        calls["n"] += 1

        if calls["n"] == 1:
            # Já existe, mas a primeira consulta não enxerga
            # `str(url)` mascara a senha, o que quebra no PostgreSQL
            url = session.get_bind().url.render_as_string(hide_password=False)
            other = create_engine(url)

            try:
                with Session(other) as concurrent:
                    concurrent.add(models.ActivityLog(
                        user_id=ana.id, hostname="PC-ANA",
                        process_name="code.exe", duration_seconds=60,
                        captured_at=T0,
                    ))
                    concurrent.commit()
            finally:
                other.dispose()

            return None

        return real(session, *args)

    monkeypatch.setattr(crud, "_find_capture", racy)

    response = _post(client, ana)

    assert response.status_code == status.HTTP_200_OK
    assert response.json()["duration_seconds"] == 60
    assert _count(db) == 1


def test_banco_impede_a_mesma_leitura_duas_vezes(db, ana):
    _row(db, ana, T0)

    with pytest.raises(IntegrityError):
        _row(db, ana, T0)

    db.rollback()


def test_banco_permite_mesma_chave_em_registros_sincronizados(db, ana):
    # O índice só vale para linhas sem started_at (leituras avulsas)
    for started in (T0 - timedelta(seconds=20), T0 - timedelta(seconds=10)):
        db.add(models.ActivityLog(
            user_id=ana.id, hostname="PC-ANA", process_name="code.exe",
            captured_at=T0, started_at=started, ended_at=T0,
        ))

    db.commit()

    assert _count(db) == 2


# BE-07: horários no futuro e tolerância de relógio
def test_captura_muito_no_futuro_retorna_422_e_nao_grava(client, db, ana):
    future = datetime.now(timezone.utc) + timedelta(
        seconds=MAX_CLOCK_SKEW_SECONDS + 120
    )

    response = _post(client, ana, captured_at=future)

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT
    assert "captured_at" in str(response.json()["detail"][0]["loc"])
    assert _count(db) == 0


def test_pequeno_desvio_de_relogio_e_aceito_e_nao_gera_idade_negativa(
    client, db, auth_headers, ana
):
    ahead = datetime.now(timezone.utc) + timedelta(
        seconds=MAX_CLOCK_SKEW_SECONDS - 60
    )

    assert _post(client, ana, captured_at=ahead).status_code == 201

    (entry,) = _realtime(client, auth_headers)

    assert entry["seconds_since_last_activity"] == 0
    assert entry["status"] == "online"


def test_horario_no_passado_e_aceito(client, db, ana):
    assert _post(client, ana,
                 captured_at=_ago(30 * 86400)).status_code == 201


def test_horario_sem_fuso_vale_como_utc(client, db, ana):
    response = _post(client, ana, captured_at="2026-11-20T13:00:00")

    assert response.status_code == status.HTTP_201_CREATED
    assert response.json()["captured_at"].startswith("2026-11-20T13:00:00")


def test_horario_sem_fuso_no_futuro_tambem_e_recusado(client, db, ana):
    future = (datetime.now(timezone.utc) + timedelta(hours=1)).replace(
        tzinfo=None
    )

    assert _post(client, ana, captured_at=future.isoformat()).status_code == 422


def test_sync_tambem_recusa_fim_no_futuro(client, db, ana):
    future = datetime.now(timezone.utc) + timedelta(hours=1)

    response = client.post(
        "/activities/sync",
        json={"activities": [{
            "client_id": str(uuid.uuid4()), "hostname": "PC-ANA",
            "process_name": "code.exe", "scope": "in_scope",
            "started_at": (future - timedelta(seconds=30)).isoformat(),
            "ended_at": future.isoformat(),
        }]},
        headers=_headers(ana),
    )

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT
    assert _count(db) == 0


def test_realtime_ignora_leitura_legada_muito_no_futuro(
    client, db, auth_headers, ana
):
    _row(db, ana, _ago(30), process="real.exe")
    _row(db, ana, datetime.now(timezone.utc) + timedelta(days=2),
         process="futura.exe")

    (entry,) = _realtime(client, auth_headers)

    assert entry["process_name"] == "real.exe"
    assert entry["seconds_since_last_activity"] >= 0


# BE-07: resumo diário no fuso de negócio
@pytest.mark.parametrize("at, expected_day", [
    (datetime(2026, 11, 20, 2, 59, 59, tzinfo=timezone.utc), "2026-11-19"),
    (datetime(2026, 11, 20, 3, 0, 0, tzinfo=timezone.utc), "2026-11-20"),
    (datetime(2026, 11, 21, 2, 59, 59, 999999, tzinfo=timezone.utc),
     "2026-11-20"),
    (datetime(2026, 11, 21, 3, 0, 0, tzinfo=timezone.utc), "2026-11-21"),
], ids=["23:59:59-do-dia-19", "00:00-do-dia-20", "23:59:59.999999-do-dia-20",
        "00:00-do-dia-21"])
def test_resumo_diario_respeita_a_virada_de_meia_noite_de_sao_paulo(
    client, db, auth_headers, ana, at, expected_day
):
    _row(db, ana, at, duration=100)

    totals = {}

    for day in ("2026-11-19", "2026-11-20", "2026-11-21"):
        users = client.get(
            SUMMARY, params={"date": day}, headers=auth_headers
        ).json()["users"]
        totals[day] = sum(u["total_seconds"] for u in users)

    assert totals == {
        day: (100 if day == expected_day else 0) for day in totals
    }


def test_atividade_da_noite_conta_no_dia_local(
    client, db, auth_headers, ana
):
    # 21:30 em São Paulo já é o dia seguinte em UTC
    _row(db, ana, datetime(2026, 11, 21, 0, 30, tzinfo=timezone.utc))

    day20 = client.get(SUMMARY, params={"date": "2026-11-20"},
                       headers=auth_headers).json()
    day21 = client.get(SUMMARY, params={"date": "2026-11-21"},
                       headers=auth_headers).json()

    assert [u["username"] for u in day20["users"]] == ["ana"]
    assert day21["users"] == []


def test_exportacao_csv_usa_o_mesmo_dia_do_resumo(
    client, db, auth_headers, ana
):
    _row(db, ana, datetime(2026, 11, 21, 0, 30, tzinfo=timezone.utc))

    day20 = client.get("/dashboard/export/csv",
                       params={"date": "2026-11-20"}, headers=auth_headers)
    day21 = client.get("/dashboard/export/csv",
                       params={"date": "2026-11-21"}, headers=auth_headers)

    assert "ana" in day20.text
    assert "ana" not in day21.text


def test_fuso_de_negocio_padrao_e_sao_paulo():
    assert DASHBOARD_TIMEZONE == "America/Sao_Paulo"
    assert local_day_bounds_utc(date(2026, 11, 20)) == (
        datetime(2026, 11, 20, 3, 0, tzinfo=timezone.utc),
        datetime(2026, 11, 21, 3, 0, tzinfo=timezone.utc),
    )


def test_limites_do_dia_em_outro_fuso():
    start, end = local_day_bounds_utc(
        date(2026, 11, 20), ZoneInfo("Asia/Tokyo")
    )

    assert start == datetime(2026, 11, 19, 15, 0, tzinfo=timezone.utc)
    assert end - start == timedelta(hours=24)


@pytest.mark.parametrize("name, key", [
    (None, "America/Sao_Paulo"),
    ("", "America/Sao_Paulo"),
    ("  UTC  ", "UTC"),
    ("Europe/Lisbon", "Europe/Lisbon"),
])
def test_resolve_fuso_de_negocio(name, key):
    assert resolve_business_timezone(name).key == key


@pytest.mark.parametrize("name", ["Marte/Olympus", "nao-e-fuso", "../etc"])
def test_fuso_de_negocio_invalido_falha_com_mensagem_clara(name):
    with pytest.raises(ValueError, match="BUSINESS_TIMEZONE"):
        resolve_business_timezone(name)


# BE-06 e BE-10: realtime, uma linha por colaborador e status
def test_realtime_retorna_uma_entrada_mesmo_com_captured_at_empatado(
    client, db, auth_headers, ana
):
    at = _ago(10)

    first = _row(db, ana, at, process="primeira.exe")
    second = _row(db, ana, at, process="segunda.exe", host="PC-ANA-2")

    (entry,) = _realtime(client, auth_headers)

    # Desempate pelo maior id (UUIDv7: o gravado por último)
    assert second.id > first.id
    assert entry["process_name"] == "segunda.exe"


def test_realtime_duas_maquinas_do_mesmo_colaborador_usa_a_mais_recente(
    client, db, auth_headers, ana
):
    _row(db, ana, _ago(120), host="PC-A", process="antiga.exe")
    _row(db, ana, _ago(5), host="PC-B", process="nova.exe")

    (entry,) = _realtime(client, auth_headers)

    assert (entry["hostname"], entry["process_name"]) == ("PC-B", "nova.exe")


def test_realtime_nunca_repete_username(client, db, auth_headers, manager, ana):
    bruno = _user(db, "bruno", manager)
    at = _ago(8)

    for user in (ana, bruno):
        for n in range(3):
            _row(db, user, at, process=f"p{n}.exe")

    names = [e["username"] for e in _realtime(client, auth_headers)]

    assert names == ["ana", "bruno"]


@pytest.mark.parametrize("age, idle, expected", [
    (10, False, "online"),
    (10, True, "ausente"),          # inativo, mas comunicando: NÃO é offline
    (301, False, "ausente"),
    (600, True, "ausente"),
    (901, False, "offline"),
    (901, True, "offline"),         # a falta de comunicação prevalece
], ids=["ativo", "inativo-recente", "sem-leitura-5min", "inativo-10min",
        "sem-leitura-15min", "inativo-e-sem-leitura"])
def test_status_separa_inatividade_de_falta_de_comunicacao(
    client, db, auth_headers, ana, age, idle, expected
):
    _row(db, ana, _ago(age), idle=idle)

    (entry,) = _realtime(client, auth_headers)

    assert entry["status"] == expected
    assert entry["is_idle"] is idle
    assert entry["seconds_since_last_activity"] >= 0


def test_realtime_so_mostra_a_equipe_do_gestor(
    client, db, auth_headers, manager, ana
):
    other = client.post(
        "/auth/register",
        json={"email": "outro@example.com", "password": MANAGER_PASSWORD},
    )

    assert other.status_code == status.HTTP_201_CREATED

    _row(db, _user(db, "estranho", other.json()), _ago(5))
    _row(db, ana, _ago(5))

    assert [e["username"] for e in _realtime(client, auth_headers)] == ["ana"]


def test_openapi_documenta_status_e_idade_do_realtime(client):
    schemas_ = client.get("/openapi.json").json()["components"]["schemas"]
    entry = schemas_["RealtimeEntry"]["properties"]
    status_schema = schemas_["RealtimeStatus"]

    assert status_schema["enum"] == ["online", "ausente", "offline"]
    assert entry["seconds_since_last_activity"]["minimum"] == 0
    assert "inatividade" in entry["is_idle"]["description"]


def test_openapi_documenta_o_reenvio_idempotente(client):
    responses = client.get("/openapi.json").json()["paths"][POST]["post"][
        "responses"
    ]

    assert {"200", "201", "401", "422"} <= set(responses)


# Migração: índice de reenvio
def _legacy_engine(tmp_path, rows=()):
    engine = create_engine(f"sqlite:///{tmp_path / 'legacy.db'}")

    with engine.begin() as conn:
        conn.execute(text("CREATE TABLE managers (id CHAR(32) PRIMARY KEY)"))
        conn.execute(text("CREATE TABLE tasks (id CHAR(32) PRIMARY KEY)"))
        conn.execute(text(
            "CREATE TABLE users (id CHAR(32) PRIMARY KEY, "
            "username VARCHAR(150) NOT NULL)"
        ))
        conn.execute(text(
            "CREATE TABLE activity_logs (id CHAR(32) PRIMARY KEY, "
            "user_id CHAR(32) NOT NULL, hostname VARCHAR(150) NOT NULL, "
            "process_name VARCHAR(255) NOT NULL, captured_at DATETIME)"
        ))

        for row_id in rows:
            conn.execute(text(
                "INSERT INTO activity_logs VALUES "
                f"('{row_id}', 'u', 'pc', 'code', '2026-11-20 13:00:00')"
            ))

    return engine


def _index_names(engine) -> set[str]:
    return {i["name"] for i in inspect(engine).get_indexes("activity_logs")}


def test_migracao_cria_o_indice_de_reenvio(tmp_path):
    engine = _legacy_engine(tmp_path, rows=["a"])

    apply_schema_upgrades(engine)
    apply_schema_upgrades(engine)  # idempotente

    assert "uq_activity_capture" in _index_names(engine)

    engine.dispose()


def test_migracao_com_duplicatas_nao_apaga_nada_e_avisa(tmp_path, caplog):
    engine = _legacy_engine(tmp_path, rows=["a", "b"])

    with caplog.at_level(logging.WARNING, logger="app.schema_upgrades"):
        apply_schema_upgrades(engine)

    assert "uq_activity_capture" not in _index_names(engine)
    assert "uq_activity_capture" in caplog.text

    with engine.connect() as conn:
        count = conn.execute(text("SELECT COUNT(*) FROM activity_logs"))

        assert count.scalar() == 2

    engine.dispose()
