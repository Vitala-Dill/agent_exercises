import { beforeEach, describe, expect, it } from 'vitest'
import { mockAuthService, setMockSession } from '@/services/mock/auth'
import { tokenStorage } from '@/services/api/client'
import { PERMISSION_CODES } from '@/lib/rbac'

const login = (username: string, password = '123456') =>
  mockAuthService.login({
    username,
    password,
    captcha_key: 'mock-captcha-key',
    captcha_code: 'ABCD',
  })

describe('Mock 登录与当前用户', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('管理员登录后返回 admin 身份与全部 38 个权限', async () => {
    const token = await login('admin')
    expect(token.access_token).toMatch(/^mock-token-/)
    expect(tokenStorage.get()).toBe(token.access_token)

    const me = await mockAuthService.getMe()
    expect(me.username).toBe('admin')
    expect(me.role).toBe('admin')
    expect(me.is_superuser).toBe(true)
    expect(new Set(me.permissions)).toEqual(new Set(PERMISSION_CODES))
  })

  it('运营人员登录后权限为 29 个且不含供应商权限', async () => {
    await login('operator')
    const me = await mockAuthService.getMe()
    expect(me.role).toBe('operator')
    expect(me.is_superuser).toBe(false)
    expect(me.permissions).toHaveLength(29)
    expect(me.permissions.some((code) => code.startsWith('provider:'))).toBe(false)
  })

  it('只读用户登录后仅有 8 个查看权限', async () => {
    await login('viewer')
    const me = await mockAuthService.getMe()
    expect(me.role).toBe('viewer')
    expect(me.permissions).toHaveLength(8)
    expect(me.permissions).toContain('agent:list')
    expect(me.permissions).not.toContain('agent:create')
  })

  it('用户名或密码错误时拒绝登录', async () => {
    await expect(login('admin', 'wrong')).rejects.toThrow('用户名或密码错误')
    await expect(login('nobody')).rejects.toThrow('用户名或密码错误')
  })

  it('停用账号拒绝登录', async () => {
    await expect(login('zhaoliu')).rejects.toThrow('账号已被禁用')
  })

  it('退出登录后无法获取当前用户', async () => {
    await login('viewer')
    mockAuthService.logout()
    expect(tokenStorage.get()).toBeNull()
    await expect(mockAuthService.getMe()).rejects.toThrow('登录状态已失效')
  })

  it('setMockSession 可直接切换身份（演示/测试工具）', async () => {
    const user = setMockSession('operator')
    expect(user.role).toBe('operator')
    const me = await mockAuthService.getMe()
    expect(me.username).toBe('operator')
  })
})
