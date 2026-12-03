from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.base_schema import ResponseSchema, PageResult
from src.core.deps import PageParams, get_current_user
from src.infra.database import get_db
from src.modules.role.schema import RoleRead
from src.modules.user.model import User
from src.modules.user.schema import (
    UserCreate,
    UserRead,
    UserRoleUpdate,
    UserWithRolesRead,
    to_user_read,
)
from src.modules.user.service import UserService
from src.rbac.deps import deny_operation, require_permission
from src.rbac.schema import UserMeRead

router = APIRouter(prefix="/users", tags=["User"])


# 依赖注入 UserService
def get_user_service(db: AsyncSession = Depends(get_db)) -> UserService:
    return UserService(db)


# POST /users
@router.post("", response_model=ResponseSchema[UserRead], summary="创建用户")
async def create_user(
    data: UserCreate,
    svc: UserService = Depends(get_user_service),
    _user: User = Depends(require_permission("user:create")),
):
    user = await svc.create_user(data)
    return ResponseSchema(data=to_user_read(user))


@router.get("/search", response_model=ResponseSchema[PageResult[UserRead]], summary="分页搜索用户")
async def list_search_results(svc: UserService = Depends(get_user_service),
                              params: PageParams = Depends(),
                              _user: User = Depends(require_permission("user:list"))):
    """分页搜索用户"""
    users, total_count = await svc.search_page(params.offset, params.page_size, params.keyword)

    users = [to_user_read(p) for p in users]
    return ResponseSchema(data=PageResult(
        items=users,
        total=total_count,
        page=params.page,
        page_size=params.page_size,
    ))


@router.get("/me", response_model=ResponseSchema[UserMeRead], summary="获取当前登录用户信息")
async def get_me(
    current_user: User = Depends(get_current_user),
    svc: UserService = Depends(get_user_service),
):
    return ResponseSchema(data=svc.get_me(current_user))


@router.get("/{user_id}", response_model=ResponseSchema[UserWithRolesRead])
async def get_user(
    user_id: int,
    svc: UserService = Depends(get_user_service),
    _user: User = Depends(require_permission("user:list")),
):
    user = await svc.get_user(user_id)
    return ResponseSchema(data=UserWithRolesRead.model_validate(user))


@router.get("", response_model=ResponseSchema[list[UserRead]])
async def list_users(
    offset: int = 0,
    limit: int = 100,
    svc: UserService = Depends(get_user_service),
    _user: User = Depends(require_permission("user:list")),
):
    users = await svc.list_users(offset, limit)
    return ResponseSchema(data=[to_user_read(u) for u in users])


# PUT /api/v1/users/{user_id}/role  设置用户唯一身份
@router.put("/{user_id}/role", response_model=ResponseSchema[UserWithRolesRead], summary="设置用户身份")
async def set_user_role(
    user_id: int,
    data: UserRoleUpdate,
    svc: UserService = Depends(get_user_service),
    actor: User = Depends(require_permission("user:assign_role")),
):
    user = await svc.set_role(user_id, data.role_code, actor)
    return ResponseSchema(data=UserWithRolesRead.model_validate(user))


# PUT /api/v1/users/{user_id}/roles  本期废弃，保留路径返回业务 403
@router.put("/{user_id}/roles", response_model=ResponseSchema, summary="分配角色（已废弃）")
async def user_assign_roles(
    user_id: int,
    _denied: None = Depends(deny_operation),
):
    return ResponseSchema()


# GET /api/v1/users/{user_id}/roles  查看用户的角色列表
@router.get("/{user_id}/roles", response_model=ResponseSchema[list[RoleRead]])
async def get_user_roles_list(
    user_id: int,
    svc: UserService = Depends(get_user_service),
    _user: User = Depends(require_permission("user:list")),
):
    user = await svc.get_user_with_roles(user_id)
    if user.roles:
        return ResponseSchema(data=[RoleRead.model_validate(r) for r in user.roles])
    return ResponseSchema(data=[])


@router.delete("/{user_id}", response_model=ResponseSchema[bool])
async def delete_user(
    user_id: int,
    svc: UserService = Depends(get_user_service),
    actor: User = Depends(require_permission("user:delete")),
):
    await svc.delete_user(user_id, actor)
    return ResponseSchema(data=True)
