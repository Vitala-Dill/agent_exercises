from pydantic import BaseModel, EmailStr

from src.modules.role.schema import RoleRead
from src.rbac.constants import pick_primary_role


class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    # 刻意保持可选，由 Service 统一抛 BizException(400)，
    # 避免 Pydantic 422 绕过统一业务响应格式
    role_code: str | None = None


class UserRead(BaseModel):
    id: int
    username: str
    email: str
    is_active: bool
    is_superuser: bool = False
    role_code: str | None = None

    # 从 orm 模型中读取数据时，需要设置 from_attributes=True
    # java 以前的 beanutils.copyProperties 方法
    model_config = {"from_attributes": True}


class UserWithRolesRead(BaseModel):
    id: int
    username: str
    email: str
    is_active: bool
    is_superuser: bool = False
    roles: list[RoleRead] = []     # 从 role 模块导入 RoleRead
    model_config = {"from_attributes": True}


class UserAssignRoles(BaseModel):
    role_ids: list[int]


class UserRoleUpdate(BaseModel):
    role_code: str


def to_user_read(user) -> UserRead:
    """ORM User → UserRead，填入选中的唯一身份编码。"""
    return UserRead(
        id=user.id,
        username=user.username,
        email=user.email,
        is_active=user.is_active,
        is_superuser=bool(getattr(user, "is_superuser", False)),
        role_code=pick_primary_role(role.code for role in user.roles),
    )
