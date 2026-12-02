import pytest
from sqlalchemy import func, select

from src.modules.permission.model import Permission
from src.modules.role.model import Role, role_permissions
from src.modules.user.model import User


@pytest.mark.asyncio
async def test_seed_counts(client, db_session, rbac_seed):
    role_count = await db_session.scalar(select(func.count()).select_from(Role))
    perm_count = await db_session.scalar(select(func.count()).select_from(Permission))
    relation_count = await db_session.scalar(select(func.count()).select_from(role_permissions))

    assert role_count == 3
    assert perm_count == 38
    assert relation_count == 75


@pytest.mark.asyncio
async def test_headers_for_viewer_can_access_login_only_route(client, headers_for):
    response = await client.get("/api/v1/users/me", headers=headers_for("viewer"))
    body = response.json()

    assert response.status_code == 200
    assert body["code"] == 200
    assert body["data"]["role"] == "viewer"


@pytest.mark.asyncio
async def test_root_account_is_superuser(db_session, rbac_seed):
    root = await db_session.scalar(select(User).where(User.username == "root"))
    assert root is not None
    assert root.is_superuser is True
