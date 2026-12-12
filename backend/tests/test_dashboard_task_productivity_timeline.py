import uuid
from datetime import date, datetime, timezone

import pytest
from fastapi import status

from app import models

from .conftest import MANAGER_PASSWORD

DAY = date(2026, 11, 20)
DAY_STR = DAY.isoformat()


@pytest.fixture()
def manager_id(registered_manager):
    return uuid.UUID(registered_manager["id"])


@pytest.fixture()
def other_manager(client, registered_manager):
    created = client.post(
        "/auth/register",
        json={"email": "outro.prod@example.com", "password": MANAGER_PASSWORD},
    ).json()
    token = client.post(
        "/auth/login",
        json={"email": "outro.prod@example.com", "password": MANAGER_PASSWORD},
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


def _task(db, manager_id, title="Task Analytics"):
    task = models.Task(manager_id=manager_id, title=title)
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


_log_seq = 0


def _log(
    db,
    user,
    *,
    task=None,
    process_name="code.exe",
    window_title="main.py",
    duration_seconds=120,
    scope="in_scope",
    is_idle=False,
    captured_at=None,
):
    global _log_seq
    _log_seq += 1
    if captured_at is None:
        captured_at = datetime(2026, 11, 20, 13, 0, _log_seq % 60, tzinfo=timezone.utc)
    log = models.ActivityLog(
        user_id=user.id,
        hostname=f"DEV-{_log_seq:02d}",
        process_name=process_name,
        window_title=window_title,
        duration_seconds=duration_seconds,
        task_id=task.id if task else None,
        scope=scope,
        is_idle=is_idle,
        captured_at=captured_at,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


def test_productivity_and_timeline_require_auth(client):
    fake_id = uuid.uuid4()
    for suffix in ("productivity", "timeline"):
        resp = client.get(f"/dashboard/tasks/{fake_id}/{suffix}?date={DAY_STR}")
        assert resp.status_code == status.HTTP_401_UNAUTHORIZED


def test_productivity_and_timeline_404_for_missing_or_other_manager_task(
    client, db, auth_headers, other_manager
):
    missing_id = uuid.uuid4()
    other_task = _task(db, other_manager["id"], title="Task de Outro Gestor")

    for task_id in (missing_id, other_task.id):
        for suffix in ("productivity", "timeline"):
            resp = client.get(
                f"/dashboard/tasks/{task_id}/{suffix}?date={DAY_STR}",
                headers=auth_headers,
            )
            assert resp.status_code == status.HTTP_404_NOT_FOUND


def test_productivity_counts_in_scope_non_idle_only(
    client, db, auth_headers, manager_id
):
    ana = _user(db, "ana", manager_id)
    bruno = _user(db, "bruno", manager_id)
    task = _task(db, manager_id, title="API Analytics")

    # Produtivo: in_scope + is_idle=False -> 600s
    _log(db, ana, task=task, duration_seconds=600, scope="in_scope", is_idle=False)
    # Produtivo (bruno): in_scope + is_idle=False -> 300s
    _log(db, bruno, task=task, duration_seconds=300, scope="in_scope", is_idle=False)
    # Não produtivo: out_of_scope -> 200s
    _log(db, ana, task=task, duration_seconds=200, scope="out_of_scope", is_idle=False)
    # Não produtivo: in_scope mas is_idle=True -> 150s
    _log(db, ana, task=task, duration_seconds=150, scope="in_scope", is_idle=True)
    # Não produtivo: scope=None -> 100s
    _log(db, ana, task=task, duration_seconds=100, scope=None, is_idle=False)
    # Outro dia (02:30 UTC == 23:30 do dia anterior em SP) -> ignorado
    _log(
        db,
        ana,
        task=task,
        duration_seconds=999,
        scope="in_scope",
        is_idle=False,
        captured_at=datetime(2026, 11, 20, 2, 30, 0, tzinfo=timezone.utc),
    )

    resp = client.get(
        f"/dashboard/tasks/{task.id}/productivity?date={DAY_STR}",
        headers=auth_headers,
    )
    assert resp.status_code == status.HTTP_200_OK
    body = resp.json()
    assert set(body.keys()) == {
        "task_id",
        "title",
        "registered_seconds",
        "productive_seconds",
    }
    assert body == {
        "task_id": str(task.id),
        "title": "API Analytics",
        "registered_seconds": 1350,
        "productive_seconds": 900,
    }

    # Filtrado por colaborador
    resp_ana = client.get(
        f"/dashboard/tasks/{task.id}/productivity?date={DAY_STR}&username=ana",
        headers=auth_headers,
    )
    assert resp_ana.status_code == status.HTTP_200_OK
    assert resp_ana.json()["registered_seconds"] == 1050
    assert resp_ana.json()["productive_seconds"] == 600


def test_timeline_returns_chronological_events_with_sp_timezone(
    client, db, auth_headers, manager_id
):
    ana = _user(db, "ana", manager_id)
    bruno = _user(db, "bruno", manager_id)
    task = _task(db, manager_id, title="Dashboard Timeline")

    later = _log(
        db,
        bruno,
        task=task,
        process_name="chrome.exe",
        window_title="Docs",
        duration_seconds=180,
        is_idle=False,
        captured_at=datetime(2026, 11, 20, 15, 0, 0, tzinfo=timezone.utc),
    )
    earlier = _log(
        db,
        ana,
        task=task,
        process_name="code.exe",
        window_title="DashboardPage.jsx",
        duration_seconds=240,
        is_idle=True,
        captured_at=datetime(2026, 11, 20, 13, 30, 0, tzinfo=timezone.utc),
    )

    resp = client.get(
        f"/dashboard/tasks/{task.id}/timeline?date={DAY_STR}",
        headers=auth_headers,
    )
    assert resp.status_code == status.HTTP_200_OK
    body = resp.json()
    assert set(body.keys()) == {"task_id", "events"}
    assert body["task_id"] == str(task.id)
    assert len(body["events"]) == 2

    first, second = body["events"]
    assert set(first.keys()) == {
        "id",
        "username",
        "process_name",
        "window_title",
        "captured_at",
        "duration_seconds",
        "is_idle",
    }
    assert first["id"] == str(earlier.id)
    assert first["username"] == "ana"
    assert first["captured_at"].endswith("-03:00")
    assert first["is_idle"] is True

    assert second["id"] == str(later.id)
    assert second["username"] == "bruno"
    assert second["captured_at"].endswith("-03:00")

    # Filtro por username
    resp_filtered = client.get(
        f"/dashboard/tasks/{task.id}/timeline?date={DAY_STR}&username=ana",
        headers=auth_headers,
    )
    assert resp_filtered.status_code == status.HTTP_200_OK
    assert [e["id"] for e in resp_filtered.json()["events"]] == [str(earlier.id)]

