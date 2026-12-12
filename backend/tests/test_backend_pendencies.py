import uuid
from datetime import datetime, timedelta, timezone

import pytest
from fastapi import status
from sqlalchemy.exc import IntegrityError

import seed as seed_module
from app import models, security

from .conftest import MANAGER_PASSWORD


@pytest.fixture()
def manager_id(registered_manager):
    return uuid.UUID(registered_manager["id"])


@pytest.fixture()
def agent_headers(db, manager_id):
    user = models.User(
        username="agente.pendencias",
        machine_name="PC-AGENTE-01",
        manager_id=manager_id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = security.create_agent_token(user.id)
    return {"Authorization": f"Bearer {token}"}, user


# BE-04 — Seed idempotente com UUID
def test_seed_is_idempotent_with_uuid_settings(db, monkeypatch):
    monkeypatch.setattr(seed_module, "SessionLocal", lambda: db)
    monkeypatch.setattr(seed_module, "engine", db.get_bind())
    monkeypatch.setattr(db, "close", lambda: None)

    seed_module.run()
    seed_module.run()

    rows = db.query(models.SystemSettings).all()
    assert len(rows) == 1
    assert isinstance(rows[0].id, uuid.UUID)
    assert rows[0].singleton_key == 1


# BE-09 — Singleton e limites operáveis
def test_system_settings_singleton_and_bounds(client, db, auth_headers):
    db.add(models.SystemSettings(singleton_key=1))
    db.commit()

    db.add(models.SystemSettings(singleton_key=1))
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()

    too_big_interval = client.put(
        "/config/",
        json={"capture_interval_seconds": 3601, "idle_timeout_seconds": 300},
        headers=auth_headers,
    )
    assert too_big_interval.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT

    too_big_idle = client.put(
        "/config/",
        json={"capture_interval_seconds": 10, "idle_timeout_seconds": 86401},
        headers=auth_headers,
    )
    assert too_big_idle.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT


# BE-13 — Autenticação em /config/ e /categories/
def test_config_and_categories_require_proper_auth(client, auth_headers, agent_headers):
    agent_hdrs, _ = agent_headers

    # Sem token -> 401
    assert client.get("/config/").status_code == status.HTTP_401_UNAUTHORIZED
    assert (
        client.put(
            "/config/",
            json={"capture_interval_seconds": 15, "idle_timeout_seconds": 180},
        ).status_code
        == status.HTTP_401_UNAUTHORIZED
    )
    assert client.get("/categories/").status_code == status.HTTP_401_UNAUTHORIZED
    assert client.get("/categories/rules").status_code == status.HTTP_401_UNAUTHORIZED

    # Agente: pode ler GET /config/, mas não pode alterar nem mexer em /categories/
    assert client.get("/config/", headers=agent_hdrs).status_code == status.HTTP_200_OK
    assert (
        client.put(
            "/config/",
            json={"capture_interval_seconds": 15, "idle_timeout_seconds": 180},
            headers=agent_hdrs,
        ).status_code
        == status.HTTP_401_UNAUTHORIZED
    )
    assert client.get("/categories/", headers=agent_hdrs).status_code == status.HTTP_401_UNAUTHORIZED

    # Gestor: pode ler e alterar tudo
    assert client.get("/config/", headers=auth_headers).status_code == status.HTTP_200_OK
    put_resp = client.put(
        "/config/",
        json={"capture_interval_seconds": 15, "idle_timeout_seconds": 180},
        headers=auth_headers,
    )
    assert put_resp.status_code == status.HTTP_200_OK
    assert put_resp.json()["idle_timeout_seconds"] == 180
    assert client.get("/categories/", headers=auth_headers).status_code == status.HTTP_200_OK


# BE-05 — Aplicar idle_timeout_seconds salvo ao realtime
def test_realtime_applies_saved_idle_timeout_seconds(client, db, auth_headers, manager_id):
    user = models.User(username="timeout.user", manager_id=manager_id)
    db.add(user)
    db.commit()
    db.refresh(user)

    db.add(
        models.ActivityLog(
            user_id=user.id,
            hostname="PC-TIMEOUT",
            process_name="code.exe",
            window_title="app.py",
            duration_seconds=30,
            is_idle=False,
            captured_at=datetime.now(timezone.utc) - timedelta(seconds=120),
        )
    )
    db.commit()

    # Com limite salvo de 60s -> 120s atrás deve aparecer ausente
    client.put(
        "/config/",
        json={"capture_interval_seconds": 10, "idle_timeout_seconds": 60},
        headers=auth_headers,
    )
    rt_short = client.get("/activities/realtime", headers=auth_headers).json()
    entry = next(e for e in rt_short if e["username"] == "timeout.user")
    assert entry["status"] == "ausente"

    # Com limite salvo de 600s -> 120s atrás volta a aparecer online
    client.put(
        "/config/",
        json={"capture_interval_seconds": 10, "idle_timeout_seconds": 600},
        headers=auth_headers,
    )
    rt_long = client.get("/activities/realtime", headers=auth_headers).json()
    entry = next(e for e in rt_long if e["username"] == "timeout.user")
    assert entry["status"] == "online"


# BE-10 — Conectividade do Agent (GET /agents/status)
def test_agents_status_separates_connectivity_from_idle_and_isolates_manager(
    client, db, auth_headers, manager_id
):
    assert client.get("/agents/status").status_code == status.HTTP_401_UNAUTHORIZED

    other = client.post(
        "/auth/register",
        json={"email": "outro.agent@example.com", "password": MANAGER_PASSWORD},
    ).json()
    other_id = uuid.UUID(other["id"])

    u_online = models.User(username="alice.conn", machine_name="PC-ALICE", manager_id=manager_id)
    u_offline = models.User(username="bruno.conn", machine_name="PC-BRUNO", manager_id=manager_id)
    u_unknown = models.User(username="carla.conn", machine_name="PC-CARLA", manager_id=manager_id)
    u_other = models.User(username="externo.conn", machine_name="PC-EXT", manager_id=other_id)
    db.add_all([u_online, u_offline, u_unknown, u_other])
    db.commit()

    now = datetime.now(timezone.utc)
    # Alice está inativa (is_idle=True), mas o servidor recebeu leitura há 20s -> conexão ONLINE
    db.add(
        models.ActivityLog(
            user_id=u_online.id,
            hostname="PC-ALICE",
            process_name="Idle",
            duration_seconds=60,
            is_idle=True,
            captured_at=now - timedelta(seconds=20),
            received_at=now - timedelta(seconds=20),
        )
    )
    # Bruno não comunica há 2000s -> conexão OFFLINE
    db.add(
        models.ActivityLog(
            user_id=u_offline.id,
            hostname="PC-BRUNO",
            process_name="code.exe",
            duration_seconds=60,
            is_idle=False,
            captured_at=now - timedelta(seconds=2000),
            received_at=now - timedelta(seconds=2000),
        )
    )
    db.commit()

    resp = client.get("/agents/status", headers=auth_headers)
    assert resp.status_code == status.HTTP_200_OK
    agents = {a["username"]: a for a in resp.json()["agents"]}

    assert "externo.conn" not in agents
    assert agents["alice.conn"]["connection_status"] == "online"
    assert agents["alice.conn"]["last_record_at"].endswith("-03:00")
    assert agents["bruno.conn"]["connection_status"] == "offline"
    assert agents["carla.conn"]["connection_status"] == "unknown"
    assert agents["carla.conn"]["last_record_at"] is None

    # Filtro por username
    filtered = client.get("/agents/status?username=alice.conn", headers=auth_headers)
    assert [a["username"] for a in filtered.json()["agents"]] == ["alice.conn"]
