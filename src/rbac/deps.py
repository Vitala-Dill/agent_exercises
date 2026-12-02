"""路由级鉴权依赖。

业务路由通过 ``Depends(require_permission("xxx:yyy"))`` 声明所需权限；
接口停用场景使用 ``Depends(deny_operation)``，任何身份（含超管）均被拒绝。
"""

from collections.abc import Awaitable, Callable

from fastapi import Depends

from src.core.deps import get_current_user
from src.core.exceptions import BizException
from src.modules.user.model import User
from src.rbac.constants import MSG_FORBIDDEN


def aggregate_permission_codes(user: User) -> set[str]:
    """汇总用户所有角色下的权限编码，去重返回；无角色返回空集。"""
    codes: set[str] = set()
    for role in user.roles:
        for permission in role.permissions:
            codes.add(permission.code)
    return codes


def require_permission(code: str) -> Callable[..., Awaitable[User]]:
    """生成一个要求指定权限点的依赖。超管直接放行。"""

    async def checker(user: User = Depends(get_current_user)) -> User:
        if user.is_superuser:
            return user
        if code not in aggregate_permission_codes(user):
            raise BizException(code=403, message=MSG_FORBIDDEN)
        return user

    return checker


def deny_operation() -> None:
    """本期停用的写接口专用依赖：始终返回无权限。"""
    raise BizException(code=403, message=MSG_FORBIDDEN)
