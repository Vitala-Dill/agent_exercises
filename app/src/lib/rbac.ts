/**
 * RBAC 单一事实源：三种固定身份、38 个显式权限点及角色权限矩阵。
 * 与后端 docs/prd/PROJECT_PRD_v3.md 第七、十二章保持一致。
 */

export const ROLE_CODES = ['admin', 'operator', 'viewer'] as const
export type RoleCode = (typeof ROLE_CODES)[number]

export const ROLE_LABELS: Record<RoleCode, string> = {
  admin: '管理员',
  operator: '运营人员',
  viewer: '只读用户',
}

export const ROLE_DESCRIPTIONS: Record<RoleCode, string> = {
  admin: '平台管理者，拥有全部功能与系统管理写权限',
  operator: '业务模块可读写，系统管理只读',
  viewer: '全部模块只读，不能执行任何写操作',
}

export interface PermissionDefinition {
  code: string
  name: string
  description: string
  module: PermissionModule
}

export type PermissionModule =
  | 'user'
  | 'role'
  | 'permission'
  | 'agent'
  | 'prompt'
  | 'knowledge'
  | 'tool'
  | 'model'
  | 'provider'

export const PERMISSION_MODULE_LABELS: Record<PermissionModule, string> = {
  user: '用户管理',
  role: '角色管理',
  permission: '权限管理',
  agent: 'Agent 管理',
  prompt: 'Prompt 管理',
  knowledge: '知识库管理',
  tool: '工具管理',
  model: '模型管理',
  provider: '供应商管理',
}

const p = (
  code: string,
  name: string,
  description: string,
): PermissionDefinition => ({
  code,
  name,
  description,
  module: code.slice(0, code.indexOf(':')) as PermissionModule,
})

export const PERMISSION_CATALOG: readonly PermissionDefinition[] = Object.freeze([
  // 系统管理（7）
  p('user:list', '查看用户', '用户列表、详情、用户角色查询'),
  p('user:create', '创建用户', '新建用户'),
  p('user:update', '修改用户', '修改用户基础信息（本期预留）'),
  p('user:delete', '删除用户', '删除用户'),
  p('user:assign_role', '设置身份', '修改用户身份'),
  p('role:list', '查看角色', '查看三种身份及其权限'),
  p('permission:list', '查看权限', '查看权限点目录'),
  // Agent（6）
  p('agent:list', '查看 Agent', '查看 Agent 列表与详情'),
  p('agent:create', '创建 Agent', '新建 Agent'),
  p('agent:update', '编辑 Agent', '编辑 Agent 配置'),
  p('agent:delete', '删除 Agent', '删除 Agent'),
  p('agent:publish', '发布 Agent', '发布、回滚 Agent 版本'),
  p('agent:operate', '启停 Agent', '启动 / 停止 Agent'),
  // Prompt（5）
  p('prompt:list', '查看 Prompt', '查看 Prompt 列表与详情'),
  p('prompt:create', '创建 Prompt', '新建 Prompt'),
  p('prompt:update', '编辑 Prompt', '编辑 Prompt'),
  p('prompt:delete', '删除 Prompt', '删除 Prompt'),
  p('prompt:publish', '发布 Prompt', '发布、回滚 Prompt 版本'),
  // 知识库（6）
  p('knowledge:list', '查看知识库', '查看知识库、文档与分段'),
  p('knowledge:create', '创建知识库', '新建知识库'),
  p('knowledge:update', '编辑知识库', '编辑知识库与分段'),
  p('knowledge:delete', '删除知识库', '删除知识库、文档与分段'),
  p('knowledge:upload', '上传文档', '上传文档、重试处理'),
  p('knowledge:retrieval_test', '检索测试', '执行知识库检索测试'),
  // 工具（5）
  p('tool:list', '查看工具', '查看工具列表与详情'),
  p('tool:create', '注册工具', '注册新工具'),
  p('tool:update', '编辑工具', '编辑、启用 / 停用工具'),
  p('tool:delete', '删除工具', '删除工具'),
  p('tool:test', '测试工具', '执行工具调用测试'),
  // 模型（4）
  p('model:list', '查看模型', '查看模型列表与详情'),
  p('model:create', '添加模型', '添加模型'),
  p('model:update', '编辑模型', '编辑模型配置'),
  p('model:delete', '删除模型', '删除模型'),
  // 供应商（5）
  p('provider:list', '查看供应商', '查看供应商列表与详情'),
  p('provider:create', '创建供应商', '创建供应商'),
  p('provider:update', '编辑供应商', '编辑供应商配置'),
  p('provider:delete', '删除供应商', '删除供应商'),
  p('provider:test', '测试连接', '测试供应商连接'),
])

export const PERMISSION_CODES: readonly string[] = Object.freeze(
  PERMISSION_CATALOG.map((item) => item.code),
)

const READ_ONLY_SYSTEM: readonly string[] = ['user:list', 'role:list', 'permission:list']

const OPERATOR_PERMISSIONS: readonly string[] = Object.freeze([
  ...READ_ONLY_SYSTEM,
  'agent:list', 'agent:create', 'agent:update', 'agent:delete', 'agent:publish', 'agent:operate',
  'prompt:list', 'prompt:create', 'prompt:update', 'prompt:delete', 'prompt:publish',
  'knowledge:list', 'knowledge:create', 'knowledge:update', 'knowledge:delete', 'knowledge:upload', 'knowledge:retrieval_test',
  'tool:list', 'tool:create', 'tool:update', 'tool:delete', 'tool:test',
  'model:list', 'model:create', 'model:update', 'model:delete',
])

const VIEWER_PERMISSIONS: readonly string[] = Object.freeze([
  ...READ_ONLY_SYSTEM,
  'agent:list',
  'prompt:list',
  'knowledge:list',
  'tool:list',
  'model:list',
])

export const ROLE_PERMISSIONS: Record<RoleCode, readonly string[]> = Object.freeze({
  admin: PERMISSION_CODES,
  operator: OPERATOR_PERMISSIONS,
  viewer: VIEWER_PERMISSIONS,
})

export const ROLE_PERMISSION_SETS: Record<RoleCode, ReadonlySet<string>> = {
  admin: new Set(ROLE_PERMISSIONS.admin),
  operator: new Set(ROLE_PERMISSIONS.operator),
  viewer: new Set(ROLE_PERMISSIONS.viewer),
}

export function isRoleCode(value: unknown): value is RoleCode {
  return typeof value === 'string' && (ROLE_CODES as readonly string[]).includes(value)
}

export function isPermissionCode(value: string): boolean {
  return PERMISSION_CODES.includes(value)
}

export interface PermissionSubject {
  is_superuser?: boolean
  role?: RoleCode | null
  permissions?: readonly string[]
}

/**
 * 权限判定：超管直接放行；否则以服务端返回的权限集合为准。
 * 服务端未返回 permissions 时，退化为按角色矩阵计算。
 */
export function hasPermission(
  subject: PermissionSubject | null | undefined,
  code: string,
): boolean {
  if (!subject) return false
  if (subject.is_superuser) return true
  if (subject.permissions) return subject.permissions.includes(code)
  if (subject.role) return ROLE_PERMISSION_SETS[subject.role].has(code)
  return false
}

export function permissionsForRole(role: RoleCode | null | undefined): readonly string[] {
  return role ? ROLE_PERMISSIONS[role] : []
}
