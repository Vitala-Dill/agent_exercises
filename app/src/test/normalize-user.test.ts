import { describe, expect, it } from 'vitest'
import { normalizeCurrentUser } from '@/services/api/auth'
import { PERMISSION_CODES } from '@/lib/rbac'

describe('normalizeCurrentUser', () => {
  it('识别 role 字符串并透传 permissions', () => {
    const user = normalizeCurrentUser({
      id: 7,
      username: 'alice',
      email: 'a@example.com',
      is_active: true,
      is_superuser: false,
      role: 'operator',
      permissions: ['user:list', 'agent:create'],
    })
    expect(user.role).toBe('operator')
    expect(user.permissions).toEqual(['user:list', 'agent:create'])
    expect(user.id).toBe(7)
  })

  it('识别 role 对象与 roles 数组', () => {
    expect(
      normalizeCurrentUser({ id: 1, role: { code: 'viewer' } }).role,
    ).toBe('viewer')
    expect(
      normalizeCurrentUser({ id: 1, roles: [{ code: 'operator' }] }).role,
    ).toBe('operator')
  })

  it('超管自动拥有全部权限', () => {
    const user = normalizeCurrentUser({
      id: 1,
      username: 'root',
      is_superuser: true,
    })
    expect(user.is_superuser).toBe(true)
    expect(new Set(user.permissions)).toEqual(new Set(PERMISSION_CODES))
  })

  it('缺少权限集合时按角色矩阵补全', () => {
    const user = normalizeCurrentUser({ id: 2, role: 'viewer' })
    expect(user.permissions).toHaveLength(8)
    expect(user.permissions).not.toContain('agent:create')
  })

  it('未返回身份时 role 为 null 且无权限', () => {
    const user = normalizeCurrentUser({ id: 3, username: 'ghost' })
    expect(user.role).toBeNull()
    expect(user.permissions).toEqual([])
  })
})
