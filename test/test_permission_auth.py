import pytest
from sqlalchemy import func, select

from src.modules.permission.model import Permission


async def _permission_id(db_session) -> int:
    return int(await db_session.scalar(select(Permission.id).limit(1)))


@pytest.mark.asyncio
async def test_permissions_readable_by_all_identities(client, headers_for, db_session):
    permission_id = await _permission_id(db_session)

    for key in ("admin", "operator", "viewer"):
        listing = await client.get("/api/v1/permissions/", headers=headers_for(key))
        body = listing.json()
        assert body["code"] == 200
        assert len(body["data"]) == 38
        assert not any(item["code"].endswith(":*") for item in body["data"])

        search = await client.get(
            "/api/v1/permissions/search?page=1&page_size=10", headers=headers_for(key)
        )
        assert search.json()["code"] == 200

        detail = await client.get(
            f"/api/v1/permissions/{permission_id}", headers=headers_for(key)
        )
        assert detail.json()["code"] == 200


@pytest.mark.asyncio
async def test_permissions_read_requires_login(client, anon_headers, db_session):
    permission_id = await _permission_id(db_session)
    for url in (
        "/api/v1/permissions/",
        "/api/v1/permissions/search?page=1&page_size=10",
        f"/api/v1/permissions/{permission_id}",
    ):
        response = await client.get(url, headers=anon_headers)
        assert response.json()["code"] == 401, url


@pytest.mark.asyncio
async def test_permission_write_endpoints_are_disabled(client, headers_for, db_session):
    permission_id = await _permission_id(db_session)
    before = await db_session.scalar(select(func.count()).select_from(Permission))

    for key in ("admin", "root"):
        for response in (
            await client.post("/api/v1/permissions", headers=headers_for(key)),
            await client.put(f"/api/v1/permissions/{permission_id}", headers=headers_for(key)),
            await client.delete(f"/api/v1/permissions/{permission_id}", headers=headers_for(key)),
        ):
            assert response.json()["code"] == 403

    assert await db_session.scalar(select(func.count()).select_from(Permission)) == before
