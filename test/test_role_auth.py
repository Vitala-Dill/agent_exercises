import pytest
from sqlalchemy import func, select

from src.modules.role.model import Role, role_permissions


async def _role_id(db_session, code: str) -> int:
    return int(await db_session.scalar(select(Role.id).where(Role.code == code)))


@pytest.mark.asyncio
async def test_roles_readable_by_all_identities(client, headers_for, db_session):
    admin_id = await _role_id(db_session, "admin")

    for key in ("admin", "operator", "viewer"):
        listing = await client.get("/api/v1/roles/", headers=headers_for(key))
        assert listing.json()["code"] == 200
        assert len(listing.json()["data"]) == 3

        search = await client.get(
            "/api/v1/roles/search?page=1&page_size=10", headers=headers_for(key)
        )
        assert search.json()["code"] == 200

        detail = await client.get(f"/api/v1/roles/{admin_id}", headers=headers_for(key))
        assert detail.json()["code"] == 200
        assert len(detail.json()["data"]["permissions"]) == 38


@pytest.mark.asyncio
async def test_roles_read_requires_login(client, anon_headers, db_session):
    admin_id = await _role_id(db_session, "admin")
    for url in (
        "/api/v1/roles/",
        "/api/v1/roles/search?page=1&page_size=10",
        f"/api/v1/roles/{admin_id}",
    ):
        response = await client.get(url, headers=anon_headers)
        assert response.json()["code"] == 401, url


@pytest.mark.asyncio
async def test_role_write_endpoints_are_disabled(client, headers_for, db_session):
    admin_id = await _role_id(db_session, "admin")
    before_roles = await db_session.scalar(select(func.count()).select_from(Role))
    before_relations = await db_session.scalar(select(func.count()).select_from(role_permissions))

    for key in ("admin", "root"):
        calls = [
            client.post("/api/v1/roles", headers=headers_for(key)),
            client.put(f"/api/v1/roles/{admin_id}", headers=headers_for(key)),
            client.delete(f"/api/v1/roles/{admin_id}", headers=headers_for(key)),
            client.put(f"/api/v1/roles/{admin_id}/permissions", headers=headers_for(key)),
        ]
        for response in await _gather(calls):
            assert response.json()["code"] == 403

    assert await db_session.scalar(select(func.count()).select_from(Role)) == before_roles
    assert await db_session.scalar(select(func.count()).select_from(role_permissions)) == before_relations


async def _gather(coroutines):
    results = []
    for coroutine in coroutines:
        results.append(await coroutine)
    return results
