from sqlalchemy.ext.asyncio import AsyncSession

from src.core.exceptions import BizException
from src.modules.user.model import User
from src.modules.user.schema import UserCreate
from src.modules.user.repository import UserRepository
from src.rbac.schema import UserMeRead
from src.rbac.service import RbacService
from src.utils.password_utils import hash_password


class UserService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = UserRepository(db)
        self.rbac = RbacService(db)

    async def create_user(self, data: UserCreate) -> User:
        # 先校验身份，再校验唯一性：缺省/非法身份一律 400，不静默降级
        role = await self.rbac.resolve_role(data.role_code)
        if await self.repo.get_by_username(data.username):
            raise BizException(code=400, message="用户名已存在")
        if await self.repo.get_by_email(data.email):
            raise BizException(code=400, message="邮箱已存在")

        user = User(
            username=data.username,
            email=data.email,
            hashed_password=hash_password(data.password),  # 项目开发时用 bcrypt 等加密
        )
        await self.repo.create(user)
        user.roles = [role]
        await self.db.flush()
        return await self.repo.get_with_roles(user.id)

    async def get_user(self, user_id: int) -> User:
        user = await self.repo.get_by_id(user_id)
        if not user:
            raise BizException(code=404, message="用户不存在")
        return user

    async def list_users(self, offset: int = 0, limit: int = 100):
        return await self.repo.get_all(offset=offset, limit=limit)

    async def set_role(self, user_id: int, role_code: str, actor: User) -> User:
        return await self.rbac.set_role(user_id, role_code, actor)

    async def get_user_with_roles(self, user_id: int) -> User:
        return await self.rbac.get_user(user_id)

    async def search_page(self, offset: int,
                          limit: int,
                          keyword: str | None) -> tuple[list[User], int]:
        return await self.repo.search_page(offset, limit, keyword)

    async def delete_user(self, user_id: int, actor: User) -> None:
        await self.rbac.delete_user(user_id, actor)

    def get_me(self, user: User) -> UserMeRead:
        return self.rbac.build_me(user)
