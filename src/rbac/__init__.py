"""RBAC 模块：权限点目录、角色矩阵、鉴权依赖与身份策略。

对外统一从本包导入，业务模块只声明权限编码，不自行实现判定逻辑。
"""

from src.rbac.constants import (
    PERMISSION_CATALOG,
    PERMISSION_CODES,
    ROLE_CODES,
    ROLE_DESCRIPTIONS,
    ROLE_NAMES,
    ROLE_PERMISSIONS,
)

__all__ = [
    "PERMISSION_CATALOG",
    "PERMISSION_CODES",
    "ROLE_CODES",
    "ROLE_DESCRIPTIONS",
    "ROLE_NAMES",
    "ROLE_PERMISSIONS",
]
