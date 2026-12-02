"""RBAC 鉴权测试基础设施。

每个测试使用独立的 SQLite 文件库，通过 dependency_overrides 覆盖 get_db，
避免污染开发库 chenguang.db。
"""

from collections.abc import AsyncIterator

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import insert
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from src.core.base_model import Base
from src.infra.database import get_db
from src.main import app
from src.modules.permission.model import Permission
from src.modules.role.model import Role, role_permissions
from src.modules.user.model import User
from src.rbac.constants import (
    PERMISSION_CATALOG,
    ROLE_CODES,
    ROLE_NAMES,
    ROLE_PERMISSIONS,
)
from src.utils.jwt_utils import encode_jwt

# 确保所有 ORM 表都注册到 Base.metadata
import src.modules.agent.model  # noqa: F401
import src.modules.knowledge.model  # noqa: F401
import src.modules.model.model  # noqa: F401
import src.modules.prompt.model  # noqa: F401
import src.modules.provider.model  # noqa: F401
import src.modules.tool.model  # noqa: F401


@pytest_asyncio.fixture
async def db_engine(tmp_path):
    db_path = (tmp_path / "rbac_test.db").as_posix()
    engine = create_async_engine(f"sqlite+aiosqlite:///{db_path}")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield engine
    await engine.dispose()


@pytest_asyncio.fixture
async def session_factory(db_engine):
    return async_sessionmaker(db_engine, class_=AsyncSession, expire_on_commit=False)


@pytest_asyncio.fixture
async def db_session(session_factory) -> AsyncIterator[AsyncSession]:
    async with session_factory() as session:
        yield session
        await session.commit()


@pytest_asyncio.fixture
async def rbac_seed(session_factory):
    """写入三个角色、38 个权限点、角色权限关联与五个测试账号。"""
    async with session_factory() as db:
        permissions: dict[str, Permission] = {}
        for code, name, desc in PERMISSION_CATALOG:
            perm = Permission(code=code, name=name, description=desc or None)
            db.add(perm)
            permissions[code] = perm

        roles: dict[str, Role] = {}
        for code in ROLE_CODES:
            role = Role(code=code, name=ROLE_NAMES[code], description=code)
            db.add(role)
            roles[code] = role
        await db.flush()

        for code in ROLE_CODES:
            for permission_code in ROLE_PERMISSIONS[code]:
                await db.execute(
                    insert(role_permissions).values(
                        role_id=roles[code].id,
                        permission_id=permissions[permission_code].id,
                    )
                )

        accounts = {
            "admin": ("admin", "admin", False),
            "operator": ("operator", "operator", False),
            "viewer": ("viewer", "viewer", False),
            "root": ("root", "admin", True),
            "norole": ("norole", None, False),
        }
        seeded: dict[str, dict] = {}
        for key, (username, role_code, is_superuser) in accounts.items():
            user = User(
                username=username,
                email=f"{username}@example.com",
                hashed_password="not-used-in-tests",
                is_active=True,
                is_superuser=is_superuser,
            )
            if role_code:
                user.roles = [roles[role_code]]
            db.add(user)
            await db.flush()
            seeded[key] = {
                "id": user.id,
                "username": username,
                "role": role_code,
                "is_superuser": is_superuser,
            }
        await db.commit()
        return seeded


@pytest_asyncio.fixture
async def client(session_factory, rbac_seed):
    async def override_get_db():
        async with session_factory() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise

    app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
def headers_for(rbac_seed):
    """根据测试账号 key 生成 Authorization 头。"""

    def _headers(key: str) -> dict[str, str]:
        user = rbac_seed[key]
        token = encode_jwt({"sub": str(user["id"])})
        return {"Authorization": f"Bearer {token}"}

    return _headers


@pytest.fixture
def anon_headers() -> dict[str, str]:
    return {}
