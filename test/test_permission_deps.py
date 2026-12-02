import pytest
from fastapi import APIRouter, Depends
from sqlalchemy import delete, select

from src.main import app
from src.modules.role.model import Role
from src.modules.user.model import User
from src.rbac.deps import aggregate_permission_codes, deny_operation, require_permission

# 仅用于测试鉴权依赖的临时路由
probe_router = APIRouter(prefix="/_probe", tags=["probe"])


@probe_router.post("/agent-create")
async def probe_agent_create(user: User = Depends(require_permission("agent:create"))):
    return {"code": 200, "data": {"user_id": user.id}}


@probe_router.post("/user-delete")
async def probe_user_delete(user: User = Depends(require_permission("user:delete"))):
    return {"code": 200, "data": {"user_id": user.id}}


@probe_router.get("/deny")
async def probe_deny(_denied: None = Depends(deny_operation)):
    return {"code": 200}


app.include_router(probe_router)


@pytest.mark.asyncio
async def test_aggregate_viewer_permissions(db_session, rbac_seed):
    user = await db_session.scalar(select(User).where(User.username == "viewer"))
    codes = aggregate_permission_codes(user)

    assert len(codes) == 8
    assert "user:list" in codes
    assert "provider:list" not in codes


@pytest.mark.asyncio
async def test_aggregate_deduplicates_permissions(db_session, rbac_seed):
    user = await db_session.scalar(select(User).where(User.username == "viewer"))
    viewer_role = user.roles[0]

    duplicated = Role(code="viewer_dup", name="重复身份", description="仅测试")
    duplicated.permissions = list(viewer_role.permissions)
    user.roles = [viewer_role, duplicated]
    await db_session.flush()

    assert len(aggregate_permission_codes(user)) == 8


@pytest.mark.asyncio
async def test_require_permission_matrix(client, headers_for, anon_headers):
    operator = await client.post("/_probe/agent-create", headers=headers_for("operator"))
    assert operator.json()["code"] == 200

    viewer = await client.post("/_probe/agent-create", headers=headers_for("viewer"))
    assert viewer.json()["code"] == 403

    root = await client.post("/_probe/agent-create", headers=headers_for("root"))
    assert root.json()["code"] == 200

    anon = await client.post("/_probe/agent-create", headers=anon_headers)
    assert anon.json()["code"] == 401


@pytest.mark.asyncio
async def test_deny_operation_rejects_everyone(client, headers_for):
    admin = await client.get("/_probe/deny", headers=headers_for("admin"))
    root = await client.get("/_probe/deny", headers=headers_for("root"))

    assert admin.json()["code"] == 403
    assert root.json()["code"] == 403


@pytest.mark.asyncio
async def test_deleted_user_token_returns_404(client, headers_for, db_session, rbac_seed):
    await db_session.execute(delete(User).where(User.id == rbac_seed["viewer"]["id"]))
    await db_session.commit()

    response = await client.post("/_probe/agent-create", headers=headers_for("viewer"))
    assert response.json()["code"] == 404


@pytest.mark.asyncio
async def test_forged_fields_do_not_escalate(client, headers_for):
    response = await client.post(
        "/_probe/user-delete",
        headers=headers_for("viewer"),
        json={"is_superuser": True, "role_code": "admin"},
    )
    assert response.json()["code"] == 403
