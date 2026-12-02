"""RBAC 单一事实源：权限点目录、角色定义与角色权限矩阵。

与 PROJECT_PRD_v3 第七章保持一致：权限编码全部显式声明，禁止通配符；
角色固定为 admin / operator / viewer，一个用户仅一个身份。
"""

from collections.abc import Iterable

ROLE_ADMIN = "admin"
ROLE_OPERATOR = "operator"
ROLE_VIEWER = "viewer"

# 顺序即收敛优先级：admin > operator > viewer
ROLE_CODES: tuple[str, str, str] = (ROLE_ADMIN, ROLE_OPERATOR, ROLE_VIEWER)

ROLE_NAMES: dict[str, str] = {
    ROLE_ADMIN: "管理员",
    ROLE_OPERATOR: "运营人员",
    ROLE_VIEWER: "只读用户",
}

ROLE_DESCRIPTIONS: dict[str, str] = {
    ROLE_ADMIN: "平台管理者，拥有全部功能权限",
    ROLE_OPERATOR: "日常运营人员，业务模块读写、系统管理只读",
    ROLE_VIEWER: "只读用户，全部模块仅可查看",
}

# (code, name, description)
PERMISSION_CATALOG: list[tuple[str, str, str]] = [
    # 系统管理 7
    ("user:list", "查看用户", "用户列表、详情、用户角色查询"),
    ("user:create", "创建用户", "新建用户"),
    ("user:update", "修改用户", "修改用户基础信息（本期预留）"),
    ("user:delete", "删除用户", "删除用户"),
    ("user:assign_role", "设置身份", "修改用户身份"),
    ("role:list", "查看角色", "查看三种身份及其权限"),
    ("permission:list", "查看权限", "查看权限点目录"),
    # Agent 6
    ("agent:list", "查看Agent", "Agent 列表、详情与版本查询"),
    ("agent:create", "创建Agent", "新建 Agent"),
    ("agent:update", "编辑Agent", "修改 Agent"),
    ("agent:delete", "删除Agent", "删除 Agent"),
    ("agent:publish", "发布Agent版本", "发布、回滚 Agent 版本"),
    ("agent:operate", "启停Agent", "启动、停止 Agent"),
    # Prompt 5
    ("prompt:list", "查看Prompt", "Prompt 列表、详情与版本查询"),
    ("prompt:create", "创建Prompt", "新建 Prompt"),
    ("prompt:update", "编辑Prompt", "修改 Prompt"),
    ("prompt:delete", "删除Prompt", "删除 Prompt"),
    ("prompt:publish", "发布Prompt版本", "发布、回滚 Prompt 版本"),
    # 知识库 6
    ("knowledge:list", "查看知识库", "知识库、文档、分段查询"),
    ("knowledge:create", "创建知识库", "新建知识库"),
    ("knowledge:update", "编辑知识库", "修改知识库与分段"),
    ("knowledge:delete", "删除知识库", "删除知识库、文档、分段"),
    ("knowledge:upload", "上传文档", "上传文档、重试处理"),
    ("knowledge:retrieval_test", "检索测试", "执行知识库检索测试"),
    # 工具 5
    ("tool:list", "查看工具", "工具列表与详情"),
    ("tool:create", "注册工具", "注册新工具"),
    ("tool:update", "编辑工具", "修改、启用、禁用工具"),
    ("tool:delete", "删除工具", "删除工具"),
    ("tool:test", "测试工具", "测试工具调用"),
    # 模型 4
    ("model:list", "查看模型", "模型列表与详情"),
    ("model:create", "添加模型", "添加模型"),
    ("model:update", "编辑模型", "修改模型"),
    ("model:delete", "删除模型", "删除模型"),
    # 供应商 5
    ("provider:list", "查看供应商", "供应商列表与详情"),
    ("provider:create", "创建供应商", "创建供应商"),
    ("provider:update", "编辑供应商", "修改供应商"),
    ("provider:delete", "删除供应商", "删除供应商"),
    ("provider:test", "测试供应商", "测试供应商连接"),
]

PERMISSION_CODES: frozenset[str] = frozenset(code for code, _, _ in PERMISSION_CATALOG)

# 系统管理只读权限，三种身份均具备
_SYSTEM_READ = frozenset({"user:list", "role:list", "permission:list"})

# 业务模块权限（除供应商外）
_BUSINESS_CODES = frozenset(
    code
    for code, _, _ in PERMISSION_CATALOG
    if code.split(":", 1)[0] in {"agent", "prompt", "knowledge", "tool", "model"}
)

# 用户写权限与供应商权限仅管理员拥有
_ADMIN_ONLY = frozenset(
    {
        "user:create",
        "user:update",
        "user:delete",
        "user:assign_role",
    }
) | frozenset(code for code in PERMISSION_CODES if code.startswith("provider:"))

ROLE_PERMISSIONS: dict[str, frozenset[str]] = {
    ROLE_ADMIN: PERMISSION_CODES,
    ROLE_OPERATOR: frozenset(_SYSTEM_READ | _BUSINESS_CODES),
    ROLE_VIEWER: frozenset(
        {
            "agent:list",
            "prompt:list",
            "knowledge:list",
            "tool:list",
            "model:list",
            "user:list",
            "role:list",
            "permission:list",
        }
    ),
}

# 统一错误消息，避免各模块各写一份
MSG_UNAUTHORIZED = "未登录或 token 已过期"
MSG_INACTIVE = "账号已被禁用"
MSG_USER_NOT_FOUND = "用户不存在"
MSG_FORBIDDEN = "无权限执行该操作"

MSG_ROLE_REQUIRED = "必须指定身份"
MSG_ROLE_INVALID = "身份不合法"
MSG_ROLE_NOT_FOUND = "身份不存在"
MSG_SELF_ROLE_DENIED = "不能修改自己的身份"
MSG_SELF_DELETE_DENIED = "不能删除自己"
MSG_SUPERUSER_ROLE_DENIED = "引导超管账号不可变更身份"
MSG_SUPERUSER_DELETE_DENIED = "引导超管账号不可删除"
MSG_LAST_ADMIN_DENIED = "系统至少保留一个管理员"


def pick_primary_role(codes: Iterable[str]) -> str | None:
    """按 admin > operator > viewer 的优先级从角色编码中选出唯一身份。"""
    available = set(codes)
    for code in ROLE_CODES:
        if code in available:
            return code
    return None
