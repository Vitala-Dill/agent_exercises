from fastapi import APIRouter, Depends

from src.core.base_schema import ResponseSchema, PageResult
from src.core.deps import PageParams
from src.infra.database import get_db
from src.modules.permission.schema import PermissionRead
from src.modules.role.schema import RoleRead
from src.modules.role.service import RoleService
from src.modules.user.model import User
from src.rbac.deps import deny_operation, require_permission
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(prefix="/roles", tags=["角色"])


# 核心就看
## 1. 依赖注入：定义 RoleService 实例的创建，需要 AsyncSession 依赖
## 2. 参数位置注入： 使用 Depends 注入 Service依赖
## 3. api 调用 service 甩锅式敲代码； api接受请求，交给service处理返回业务数据，api把业务数据封装为前端要用的schema
def get_role_service(db: AsyncSession = Depends(get_db)) -> RoleService:
    return RoleService(db)


@router.get("/search", response_model=ResponseSchema[PageResult[RoleRead]], summary="分页搜索角色")
async def list_search_results(svc: RoleService = Depends(get_role_service),
                              params: PageParams = Depends(),
                              _user: User = Depends(require_permission("role:list"))):
    """分页搜索角色"""
    roles, total_count = await svc.search_page(params.offset, params.page_size, params.keyword)

    roles = [RoleRead.model_validate(p) for p in roles]

    return ResponseSchema(data=PageResult(
        items=roles,
        total=total_count,
        page=params.page,
        page_size=params.page_size,
    ))


# POST  /api/v1/roles   创建角色（本期停用）
@router.post("", response_model=ResponseSchema[RoleRead], summary="创建角色（已停用）")
async def create_role(_denied: None = Depends(deny_operation)):
    return ResponseSchema()


# GET   /api/v1/roles/{role_id} 角色详情（含权限列表）
@router.get("/{role_id}", response_model=ResponseSchema[RoleRead])
async def get_role(role_id: int,
                   service: RoleService = Depends(get_role_service),
                   _user: User = Depends(require_permission("role:list"))):
    data = await service.get_role(role_id)
    permissions = [PermissionRead.model_validate(p) for p in data.permissions]

    rd = RoleRead.model_validate(data)
    rd.permissions = permissions
    return ResponseSchema[RoleRead](data=rd)


# GET   /api/v1/roles   角色列表
@router.get("/", response_model=ResponseSchema[list[RoleRead]])
async def get_roles(service: RoleService = Depends(get_role_service),
                    _user: User = Depends(require_permission("role:list"))):
    data = await service.list_roles()
    return ResponseSchema[list[RoleRead]](data=[RoleRead.model_validate(r) for r in data])


# PUT   /api/v1/roles/{role_id} 更新角色（本期停用）
@router.put("/{role_id}", response_model=ResponseSchema[RoleRead], summary="更新角色（已停用）")
async def update_role(role_id: int, _denied: None = Depends(deny_operation)):
    return ResponseSchema()


# DELETE    /api/v1/roles/{role_id} 删除角色（本期停用）
@router.delete("/{role_id}", response_model=ResponseSchema[None], summary="删除角色（已停用）")
async def delete_role(role_id: int, _denied: None = Depends(deny_operation)):
    return ResponseSchema[None](data=None)


# PUT   /api/v1/roles/{role_id}/permissions 给角色分配权限（本期停用）
@router.put("/{role_id}/permissions", response_model=ResponseSchema[RoleRead], summary="分配权限（已停用）")
async def update_role_permissions(role_id: int, _denied: None = Depends(deny_operation)):
    return ResponseSchema()
