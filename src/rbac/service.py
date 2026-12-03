"""RBAC 身份策略：角色合法性、身份设置、自我保护与最后管理员校验。"""

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.exceptions import BizException
from src.modules.role.model import Role, user_roles
from src.modules.role.repository import RoleRepository
from src.modules.user.model import User
from src.modules.user.repository import UserRepository
from src.rbac.constants import (
    MSG_LAST_ADMIN_DENIED,
    MSG_ROLE_INVALID,
    MSG_ROLE_NOT_FOUND,
    MSG_ROLE_REQUIRED,
    MSG_SELF_DELETE_DENIED,
    MSG_SELF_ROLE_DENIED,
    MSG_SUPERUSER_DELETE_DENIED,
    MSG_SUPERUSER_ROLE_DENIED,
    MSG_USER_NOT_FOUND,
    PERMISSION_CODES,
    ROLE_ADMIN,
    ROLE_CODES,
    pick_primary_role,
)
from src.rbac.deps import aggregate_permission_codes
from src.rbac.schema import UserMeRead


class RbacService:
    """所有涉及“身份”的业务规则集中在此，路由层只负责鉴权与参数传递。"""

    def __init__(self, db: AsyncSession):
        self.db = db
        self.user_repo = UserRepository(db)
        self.role_repo = RoleRepository(db)

    @staticmethod
    def primary_role_code(user: User) -> str | None:
        return pick_primary_role(role.code for role in user.roles)

    async def resolve_role(self, role_code: str | None) -> Role:
        """校验并返回目标角色：缺失、非法、库中不存在分别返回 400。"""
        code = (role_code or "").strip()
        if not code:
            raise BizException(code=400, message=MSG_ROLE_REQUIRED)
        if code not in ROLE_CODES:
            raise BizException(code=400, message=MSG_ROLE_INVALID)
        role = await self.role_repo.get_by_code(code)
        if not role:
            raise BizException(code=400, message=MSG_ROLE_NOT_FOUND)
        return role

    async def count_admins(self) -> int:
        """拥有 admin 角色或 is_superuser 的用户去重计数。"""
        admin_ids = (
            select(user_roles.c.user_id)
            .join(Role, Role.id == user_roles.c.role_id)
            .where(Role.code == ROLE_ADMIN)
        )
        stmt = select(func.count(func.distinct(User.id))).where(
            or_(User.is_superuser.is_(True), User.id.in_(admin_ids))
        )
        return int((await self.db.execute(stmt)).scalar_one())

    async def get_user(self, user_id: int) -> User:
        user = await self.user_repo.get_with_roles(user_id)
        if not user:
            raise BizException(code=404, message=MSG_USER_NOT_FOUND)
        return user

    async def set_role(self, user_id: int, role_code: str, actor: User) -> User:
        target = await self.get_user(user_id)
        if target.id == actor.id:
            raise BizException(code=400, message=MSG_SELF_ROLE_DENIED)
        if target.is_superuser:
            raise BizException(code=400, message=MSG_SUPERUSER_ROLE_DENIED)

        role = await self.resolve_role(role_code)
        current = self.primary_role_code(target)
        if current == ROLE_ADMIN and role.code != ROLE_ADMIN:
            if await self.count_admins() <= 1:
                raise BizException(code=400, message=MSG_LAST_ADMIN_DENIED)

        target.roles = [role]
        await self.db.flush()
        return await self.get_user(target.id)

    async def delete_user(self, user_id: int, actor: User) -> None:
        target = await self.get_user(user_id)
        if target.id == actor.id:
            raise BizException(code=400, message=MSG_SELF_DELETE_DENIED)
        if target.is_superuser:
            raise BizException(code=400, message=MSG_SUPERUSER_DELETE_DENIED)
        if self.primary_role_code(target) == ROLE_ADMIN:
            if await self.count_admins() <= 1:
                raise BizException(code=400, message=MSG_LAST_ADMIN_DENIED)

        # roles 关系已由 get_with_roles 预加载，ORM 删除用户时会同步清理 user_roles 关联；
        # 不要再用 delete(user_roles) 手工删除，否则会与级联删除重复并触发 StaleDataError。
        await self.db.delete(target)
        await self.db.flush()

    def build_me(self, user: User) -> UserMeRead:
        if user.is_superuser:
            permissions = sorted(PERMISSION_CODES)
        else:
            permissions = sorted(aggregate_permission_codes(user))
        return UserMeRead(
            id=user.id,
            username=user.username,
            email=user.email,
            is_active=user.is_active,
            is_superuser=user.is_superuser,
            role=self.primary_role_code(user),
            permissions=permissions,
        )
