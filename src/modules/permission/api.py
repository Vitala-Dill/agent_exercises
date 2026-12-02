from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.base_schema import PageResult, ResponseSchema
from src.core.deps import PageParams
from src.infra.database import get_db
from src.modules.permission.schema import PermissionRead
from src.modules.permission.service import PermissionService
from src.modules.user.model import User
from src.rbac.deps import deny_operation, require_permission

router = APIRouter(prefix="/permissions", tags=["权限"])


def get_permission_service(db: AsyncSession = Depends(get_db)) -> PermissionService:
    return PermissionService(db)


@router.get("/search", response_model=ResponseSchema[PageResult[PermissionRead]], summary="分页搜索权限")
async def list_search_results(svc: PermissionService = Depends(get_permission_service),
                              params: PageParams = Depends(),
                              _user: User = Depends(require_permission("permission:list"))):
    """分页搜索权限"""
    perms, total_count = await svc.search_page(params.offset, params.page_size, params.keyword)

    perms = [PermissionRead.model_validate(p) for p in perms]

    return ResponseSchema(data=PageResult(
        items=perms,
        total=total_count,
        page=params.page,
        page_size=params.page_size,
    ))


# GET	/api/v1/permissions/{permission_id}	权限详情
@router.get("/{permission_id}", response_model=ResponseSchema[PermissionRead], summary="获取权限详情")
async def get_permission(permission_id: int,
                         svc: PermissionService = Depends(get_permission_service),
                         _user: User = Depends(require_permission("permission:list"))):
    perm = await svc.get_permission(permission_id)
    return ResponseSchema(data=PermissionRead.model_validate(perm))


@router.get("/", response_model=ResponseSchema[list[PermissionRead]], summary="获取所有权限列表")
async def list_permissions(service: PermissionService = Depends(get_permission_service),
                           _user: User = Depends(require_permission("permission:list"))):
    """获取所有权限"""
    permissions = await service.list_permissions()
    perms = [PermissionRead.model_validate(p) for p in permissions]
    return ResponseSchema(data=perms)


# POST	/api/v1/permissions	创建权限（本期停用）
@router.post("", response_model=ResponseSchema[PermissionRead], summary="创建权限（已停用）")
async def create_permission(_denied: None = Depends(deny_operation)):
    return ResponseSchema()


# PUT	/api/v1/permissions/{permission_id}	更新权限（本期停用）
@router.put("/{permission_id}", response_model=ResponseSchema[PermissionRead], summary="更新权限（已停用）")
async def update_permission(permission_id: int, _denied: None = Depends(deny_operation)):
    return ResponseSchema()


# DELETE	/api/v1/permissions/{permission_id}	删除权限（本期停用）
@router.delete("/{permission_id}", response_model=ResponseSchema, summary="删除权限（已停用）")
async def delete_permission(permission_id: int, _denied: None = Depends(deny_operation)):
    return ResponseSchema()
