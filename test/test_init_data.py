import pytest
from sqlalchemy import func, insert, select

from init_data import (
    PERM_DEFS,
    ROLE_DEFS,
    seed_demo_users,
    sync_rbac,
)
from src.modules.permission.model import Permission
from src.modules.role.model import Role, role_permissions
from src.modules.user.model import User
from src.utils.password_utils import hash_password


def test_initialization_definitions_follow_catalog():
    assert len(ROLE_DEFS) == 3
    assert {code for code, _, _ in ROLE_DEFS} == {"admin", "operator", "viewer"}
    assert len(PERM_DEFS) == 38
    assert not any(code.endswith(":*") for code, _, _ in PERM_DEFS)


async def _count(db, model) -> int:
    return int(await db.scalar(select(func.count()).select_from(model)))


@pytest.mark.asyncio
async def test_sync_rbac_cleans_wildcards_and_rebuilds_bindings(db_session):
    # 构造旧状态：通配权限 + operator 仅绑定三个系统读权限
    old_permissions = {}
    for code in ("user:list", "role:list", "permission:list", "agent:*"):
        perm = Permission(code=code, name=code, description="old")
        db_session.add(perm)
        old_permissions[code] = perm
    admin_role = Role(code="admin", name="管理员", description="old")
    operator_role = Role(code="operator", name="运营人员", description="old")
    db_session.add_all([admin_role, operator_role])
    await db_session.flush()

    for code in ("user:list", "role:list", "permission:list", "agent:*"):
        await db_session.execute(
            insert(role_permissions).values(
                role_id=operator_role.id, permission_id=old_permissions[code].id
            )
        )
    await db_session.flush()

    await sync_rbac(db_session)

    assert await _count(db_session, Role) == 3
    assert await _count(db_session, Permission) == 38
    assert await _count(db_session, role_permissions) == 75

    permissions = {
        p.code: p for p in (await db_session.execute(select(Permission))).scalars()
    }
    assert not any(code.endswith(":*") for code in permissions)

    roles = {r.code: r for r in (await db_session.execute(select(Role))).scalars()}
    operator_codes = {p.code for p in roles["operator"].permissions}
    viewer_codes = {p.code for p in roles["viewer"].permissions}

    assert len(operator_codes) == 29
    assert "agent:create" in operator_codes
    assert "provider:list" not in operator_codes
    assert viewer_codes == {
        "agent:list", "prompt:list", "knowledge:list", "tool:list",
        "model:list", "user:list", "role:list", "permission:list",
    }


@pytest.mark.asyncio
async def test_sync_rbac_converges_users_to_single_identity(db_session):
    await sync_rbac(db_session)
    roles = {r.code: r for r in (await db_session.execute(select(Role))).scalars()}

    user_a = User(
        username="a", email="a@example.com", hashed_password=hash_password("secret")
    )
    user_b = User(
        username="b", email="b@example.com", hashed_password="x",
        roles=[roles["operator"], roles["viewer"]],
    )
    user_c = User(
        username="c", email="c@example.com", hashed_password="x",
        roles=[roles["admin"], roles["operator"]],
    )
    user_d = User(
        username="d", email="d@example.com", hashed_password="x", is_superuser=True,
    )
    db_session.add_all([user_a, user_b, user_c, user_d])
    await db_session.flush()

    original_hash = user_a.hashed_password
    original_created = user_a.created_at

    await sync_rbac(db_session)

    users = {
        u.username: u for u in (await db_session.execute(select(User))).scalars()
    }
    assert [r.code for r in users["a"].roles] == ["viewer"]
    assert [r.code for r in users["b"].roles] == ["operator"]
    assert [r.code for r in users["c"].roles] == ["admin"]
    assert [r.code for r in users["d"].roles] == ["admin"]
    assert all(len(u.roles) == 1 for u in users.values())
    assert users["a"].hashed_password == original_hash
    assert users["a"].created_at == original_created


@pytest.mark.asyncio
async def test_sync_rbac_and_seed_users_are_idempotent(db_session):
    await sync_rbac(db_session)
    await seed_demo_users(db_session)
    await db_session.flush()

    first = (
        await _count(db_session, Role),
        await _count(db_session, Permission),
        await _count(db_session, role_permissions),
        await _count(db_session, User),
    )

    await sync_rbac(db_session)
    await seed_demo_users(db_session)
    await db_session.flush()

    second = (
        await _count(db_session, Role),
        await _count(db_session, Permission),
        await _count(db_session, role_permissions),
        await _count(db_session, User),
    )

    assert first == second == (3, 38, 75, 1)

    admin = await db_session.scalar(select(User).where(User.username == "admin"))
    assert admin.is_superuser is True
    assert [r.code for r in admin.roles] == ["admin"]
