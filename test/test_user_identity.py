from types import SimpleNamespace

import pytest
from sqlalchemy import func, select

from src.core.exceptions import BizException
from src.modules.user.model import User
from src.rbac.service import RbacService

USER_CREATE_URL = "/api/v1/users"


def _create_payload(username: str, role_code: str | None = "viewer") -> dict:
    payload = {
        "username": username,
        "email": f"{username}@example.com",
        "password": "123456",
    }
    if role_code is not None:
        payload["role_code"] = role_code
    return payload


async def _user_count(db_session) -> int:
    return int(await db_session.scalar(select(func.count()).select_from(User)))


@pytest.mark.asyncio
async def test_admin_creates_viewer(client, headers_for, db_session):
    response = await client.post(
        USER_CREATE_URL, headers=headers_for("admin"), json=_create_payload("new_viewer")
    )
    body = response.json()

    assert body["code"] == 200
    assert body["data"]["role_code"] == "viewer"

    roles = await client.get(
        f"/api/v1/users/{body['data']['id']}/roles", headers=headers_for("admin")
    )
    assert [r["code"] for r in roles.json()["data"]] == ["viewer"]


@pytest.mark.asyncio
async def test_create_without_role_returns_400(client, headers_for, db_session):
    before = await _user_count(db_session)
    response = await client.post(
        USER_CREATE_URL, headers=headers_for("admin"), json=_create_payload("no_role", role_code=None)
    )

    assert response.json()["code"] == 400
    assert response.json()["message"] == "必须指定身份"
    assert await _user_count(db_session) == before


@pytest.mark.asyncio
async def test_create_with_invalid_role_returns_400(client, headers_for):
    response = await client.post(
        USER_CREATE_URL, headers=headers_for("admin"), json=_create_payload("bad_role", "superadmin")
    )
    assert response.json()["code"] == 400
    assert response.json()["message"] == "身份不合法"


@pytest.mark.asyncio
async def test_admin_creates_admin_without_superuser(client, headers_for, db_session):
    response = await client.post(
        USER_CREATE_URL, headers=headers_for("admin"), json=_create_payload("new_admin", "admin")
    )
    body = response.json()

    assert body["code"] == 200
    assert body["data"]["role_code"] == "admin"

    created = await db_session.scalar(select(User).where(User.username == "new_admin"))
    assert created.is_superuser is False
    assert [r.code for r in created.roles] == ["admin"]


@pytest.mark.asyncio
async def test_create_requires_admin_permission(client, headers_for, anon_headers):
    for key in ("operator", "viewer"):
        response = await client.post(
            USER_CREATE_URL, headers=headers_for(key), json=_create_payload(f"by_{key}")
        )
        assert response.json()["code"] == 403

    anon = await client.post(USER_CREATE_URL, headers=anon_headers, json=_create_payload("by_anon"))
    assert anon.json()["code"] == 401


@pytest.mark.asyncio
async def test_user_reads_open_to_all_identities(client, headers_for, anon_headers, rbac_seed):
    admin_id = rbac_seed["admin"]["id"]
    urls = [
        "/api/v1/users/search?page=1&page_size=10",
        "/api/v1/users",
        f"/api/v1/users/{admin_id}",
        f"/api/v1/users/{admin_id}/roles",
    ]
    for key in ("admin", "operator", "viewer"):
        for url in urls:
            response = await client.get(url, headers=headers_for(key))
            assert response.json()["code"] == 200, url
            assert "hashed_password" not in response.text
            assert "password" not in response.text

    for url in urls:
        anon = await client.get(url, headers=anon_headers)
        assert anon.json()["code"] == 401, url


@pytest.mark.asyncio
async def test_admin_sets_other_user_role(client, headers_for, rbac_seed):
    viewer_id = rbac_seed["viewer"]["id"]
    response = await client.put(
        f"/api/v1/users/{viewer_id}/role",
        headers=headers_for("admin"),
        json={"role_code": "operator"},
    )

    assert response.json()["code"] == 200
    assert [r["code"] for r in response.json()["data"]["roles"]] == ["operator"]


@pytest.mark.asyncio
async def test_cannot_change_own_role(client, headers_for, rbac_seed):
    response = await client.put(
        f"/api/v1/users/{rbac_seed['admin']['id']}/role",
        headers=headers_for("admin"),
        json={"role_code": "viewer"},
    )
    assert response.json()["code"] == 400
    assert response.json()["message"] == "不能修改自己的身份"


@pytest.mark.asyncio
async def test_cannot_change_superuser_role(client, headers_for, rbac_seed):
    response = await client.put(
        f"/api/v1/users/{rbac_seed['root']['id']}/role",
        headers=headers_for("admin"),
        json={"role_code": "viewer"},
    )
    assert response.json()["code"] == 400
    assert response.json()["message"] == "引导超管账号不可变更身份"


@pytest.mark.asyncio
async def test_set_role_requires_admin(client, headers_for, rbac_seed):
    for key in ("operator", "viewer"):
        response = await client.put(
            f"/api/v1/users/{rbac_seed['viewer']['id']}/role",
            headers=headers_for(key),
            json={"role_code": "admin"},
        )
        assert response.json()["code"] == 403


@pytest.mark.asyncio
async def test_deprecated_assign_roles_endpoint_is_disabled(client, headers_for, rbac_seed):
    response = await client.put(
        f"/api/v1/users/{rbac_seed['viewer']['id']}/roles",
        headers=headers_for("root"),
        json={"role_ids": [1]},
    )
    assert response.json()["code"] == 403


@pytest.mark.asyncio
async def test_last_admin_cannot_be_demoted(client, db_session):
    root = await db_session.scalar(select(User).where(User.username == "root"))
    root.is_superuser = False
    root.roles = []
    admin = await db_session.scalar(select(User).where(User.username == "admin"))
    await db_session.flush()

    service = RbacService(db_session)
    with pytest.raises(BizException) as exc:
        await service.set_role(admin.id, "viewer", SimpleNamespace(id=-1))

    assert exc.value.code == 400
    assert exc.value.message == "系统至少保留一个管理员"


@pytest.mark.asyncio
async def test_admin_deletes_normal_user(client, headers_for, rbac_seed):
    response = await client.delete(
        f"/api/v1/users/{rbac_seed['norole']['id']}", headers=headers_for("admin")
    )
    assert response.json()["code"] == 200


@pytest.mark.asyncio
async def test_cannot_delete_self(client, headers_for, rbac_seed):
    response = await client.delete(
        f"/api/v1/users/{rbac_seed['admin']['id']}", headers=headers_for("admin")
    )
    assert response.json()["code"] == 400
    assert response.json()["message"] == "不能删除自己"


@pytest.mark.asyncio
async def test_cannot_delete_superuser(client, headers_for, rbac_seed):
    response = await client.delete(
        f"/api/v1/users/{rbac_seed['root']['id']}", headers=headers_for("admin")
    )
    assert response.json()["code"] == 400
    assert response.json()["message"] == "引导超管账号不可删除"


@pytest.mark.asyncio
async def test_delete_requires_admin(client, headers_for, rbac_seed):
    for key in ("operator", "viewer"):
        response = await client.delete(
            f"/api/v1/users/{rbac_seed['norole']['id']}", headers=headers_for(key)
        )
        assert response.json()["code"] == 403


@pytest.mark.asyncio
async def test_last_admin_cannot_be_deleted(client, db_session):
    root = await db_session.scalar(select(User).where(User.username == "root"))
    root.is_superuser = False
    root.roles = []
    admin = await db_session.scalar(select(User).where(User.username == "admin"))
    await db_session.flush()

    service = RbacService(db_session)
    with pytest.raises(BizException) as exc:
        await service.delete_user(admin.id, SimpleNamespace(id=-1))

    assert exc.value.code == 400
    assert exc.value.message == "系统至少保留一个管理员"


@pytest.mark.asyncio
async def test_me_permissions_by_identity(client, headers_for):
    expected = {"viewer": 8, "operator": 29, "admin": 38, "root": 38}
    for key, count in expected.items():
        response = await client.get("/api/v1/users/me", headers=headers_for(key))
        body = response.json()
        assert body["code"] == 200
        assert len(body["data"]["permissions"]) == count
        assert "hashed_password" not in response.text

    operator = await client.get("/api/v1/users/me", headers=headers_for("operator"))
    assert "provider:list" not in operator.json()["data"]["permissions"]


@pytest.mark.asyncio
async def test_me_without_role(client, headers_for):
    response = await client.get("/api/v1/users/me", headers=headers_for("norole"))
    body = response.json()

    assert body["code"] == 200
    assert body["data"]["role"] is None
    assert body["data"]["permissions"] == []


@pytest.mark.asyncio
async def test_me_requires_login(client, anon_headers):
    response = await client.get("/api/v1/users/me", headers=anon_headers)
    assert response.json()["code"] == 401
