import { describe, expect, it } from 'vitest'
import {
  PERMISSION_CATALOG,
  PERMISSION_CODES,
  ROLE_CODES,
  ROLE_PERMISSIONS,
  hasPermission,
  isRoleCode,
} from '@/lib/rbac'

describe('RBAC 权限目录', () => {
  it('包含 38 个权限点且编码唯一', () => {
    expect(PERMISSION_CATALOG).toHaveLength(38)
    expect(new Set(PERMISSION_CODES).size).toBe(38)
  })

  it('所有权限编码均为「模块:操作」且不含通配符', () => {
    for (const code of PERMISSION_CODES) {
      expect(code.match(/:/g)).toHaveLength(1)
      expect(code.startsWith('*')).toBe(false)
      expect(code.endsWith(':*')).toBe(false)
      expect(code).not.toBe('*')
    }
  })

  it('按模块统计数量符合 PRD', () => {
    const count = (module: string) =>
      PERMISSION_CODES.filter((code) => code.startsWith(`${module}:`)).length
    expect(count('user')).toBe(5)
    expect(count('role')).toBe(1)
    expect(count('permission')).toBe(1)
    expect(count('agent')).toBe(6)
    expect(count('prompt')).toBe(5)
    expect(count('knowledge')).toBe(6)
    expect(count('tool')).toBe(5)
    expect(count('model')).toBe(4)
    expect(count('provider')).toBe(5)
  })

  it('管理员拥有全部权限', () => {
    expect(new Set(ROLE_PERMISSIONS.admin)).toEqual(new Set(PERMISSION_CODES))
  })

  it('运营人员拥有 29 个权限：业务读写 + 系统只读，无供应商权限', () => {
    const permissions = ROLE_PERMISSIONS.operator
    expect(permissions).toHaveLength(29)
    expect(permissions).toContain('agent:create')
    expect(permissions).toContain('knowledge:upload')
    expect(permissions).toContain('model:update')
    expect(permissions).toContain('tool:test')
    expect(permissions).toContain('user:list')
    expect(permissions.filter((code) => code.startsWith('provider:'))).toHaveLength(0)
    for (const code of ['user:create', 'user:update', 'user:delete', 'user:assign_role']) {
      expect(permissions).not.toContain(code)
    }
  })

  it('只读用户仅有 8 个查看权限', () => {
    expect(new Set(ROLE_PERMISSIONS.viewer)).toEqual(
      new Set([
        'agent:list',
        'prompt:list',
        'knowledge:list',
        'tool:list',
        'model:list',
        'user:list',
        'role:list',
        'permission:list',
      ]),
    )
  })

  it('所有角色权限均为权限目录子集', () => {
    for (const role of ROLE_CODES) {
      for (const code of ROLE_PERMISSIONS[role]) {
        expect(PERMISSION_CODES).toContain(code)
      }
    }
  })
})

describe('权限判定 hasPermission', () => {
  it('超管无条件放行', () => {
    expect(
      hasPermission({ is_superuser: true, role: null, permissions: [] }, 'provider:delete'),
    ).toBe(true)
  })

  it('服务端权限集合优先于角色矩阵', () => {
    expect(
      hasPermission({ role: 'viewer', permissions: ['agent:create'] }, 'agent:create'),
    ).toBe(true)
  })

  it('无 permissions 时按角色矩阵回退', () => {
    expect(hasPermission({ role: 'viewer' }, 'agent:create')).toBe(false)
    expect(hasPermission({ role: 'operator' }, 'agent:create')).toBe(true)
    expect(hasPermission({ role: 'operator' }, 'provider:list')).toBe(false)
    expect(hasPermission({ role: 'admin' }, 'provider:delete')).toBe(true)
  })

  it('未登录或无角色一律无权限', () => {
    expect(hasPermission(null, 'agent:list')).toBe(false)
    expect(hasPermission({ role: null, permissions: [] }, 'user:list')).toBe(false)
  })

  it('角色编码校验只接受三种身份', () => {
    expect(isRoleCode('admin')).toBe(true)
    expect(isRoleCode('operator')).toBe(true)
    expect(isRoleCode('viewer')).toBe(true)
    expect(isRoleCode('developer')).toBe(false)
    expect(isRoleCode(null)).toBe(false)
  })
})
