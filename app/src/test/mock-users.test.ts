import { beforeEach, describe, expect, it } from 'vitest'
import { setMockSession } from '@/services/mock/auth'
import { mockUserService } from '@/services/mock/users'
import { getMockUserRecords } from '@/services/mock/data/rbac-users'
import type { CreateUserPayload } from '@/services/types/user'

describe('Mock 用户服务：身份与自我保护', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('管理员可分页查询用户并包含身份', async () => {
    setMockSession('admin')
    const page = await mockUserService.getUsers({ page: 1, page_size: 5 })
    expect(page.total).toBe(6)
    expect(page.items).toHaveLength(5)
    expect(page.items[0]).toMatchObject({ username: 'admin', role: 'admin', is_superuser: true })
    expect(page.items.map((user) => user.role)).toContain('operator')
    expect(page.items.map((user) => user.role)).toContain('viewer')
  })

  it('支持按用户名或邮箱关键字搜索', async () => {
    setMockSession('viewer')
    const page = await mockUserService.getUsers({ keyword: 'zhangsan' })
    expect(page.total).toBe(1)
    expect(page.items[0].role).toBe('operator')
  })

  it('管理员创建用户成功，身份来自 role_code', async () => {
    setMockSession('admin')
    const created = await mockUserService.createUser({
      username: 'newbie',
      email: 'newbie@example.com',
      password: '123456',
      role_code: 'viewer',
    })
    expect(created.role).toBe('viewer')
    expect(created.is_superuser).toBe(false)
    expect(getMockUserRecords().some((user) => user.username === 'newbie')).toBe(true)
  })

  it('管理员可创建管理员身份用户，且新用户不具备超管标记', async () => {
    setMockSession('admin')
    const created = await mockUserService.createUser({
      username: 'admin_new',
      email: 'admin_new@example.com',
      password: '123456',
      role_code: 'admin',
    })
    expect(created.role).toBe('admin')
    expect(created.is_superuser).toBe(false)
  })

  it('创建用户缺少身份或身份非法时返回 400', async () => {
    setMockSession('admin')
    await expect(
      mockUserService.createUser({
        username: 'norole',
        email: 'norole@example.com',
        password: '123456',
      } as CreateUserPayload),
    ).rejects.toMatchObject({ code: 400 })

    await expect(
      mockUserService.createUser({
        username: 'badrole',
        email: 'badrole@example.com',
        password: '123456',
        role_code: 'developer',
      } as unknown as CreateUserPayload),
    ).rejects.toMatchObject({ code: 400 })
  })

  it('用户名重复时返回 400', async () => {
    setMockSession('admin')
    await expect(
      mockUserService.createUser({
        username: 'admin',
        email: 'another@example.com',
        password: '123456',
        role_code: 'viewer',
      }),
    ).rejects.toMatchObject({ code: 400 })
  })

  it('运营人员与只读用户不能创建用户（403）', async () => {
    setMockSession('operator')
    await expect(
      mockUserService.createUser({
        username: 'x1',
        email: 'x1@example.com',
        password: '123456',
        role_code: 'viewer',
      }),
    ).rejects.toMatchObject({ code: 403 })

    setMockSession('viewer')
    await expect(
      mockUserService.createUser({
        username: 'x2',
        email: 'x2@example.com',
        password: '123456',
        role_code: 'viewer',
      }),
    ).rejects.toMatchObject({ code: 403 })
  })

  it('运营人员与只读用户不能删除用户或设置身份（403）', async () => {
    setMockSession('operator')
    await expect(mockUserService.deleteUser(3)).rejects.toMatchObject({ code: 403 })
    await expect(mockUserService.setUserRole(3, 'admin')).rejects.toMatchObject({ code: 403 })

    setMockSession('viewer')
    await expect(mockUserService.deleteUser(2)).rejects.toMatchObject({ code: 403 })
    await expect(mockUserService.setUserRole(2, 'admin')).rejects.toMatchObject({ code: 403 })
  })

  it('管理员不能删除自己或修改自己的身份', async () => {
    setMockSession('admin')
    await expect(mockUserService.deleteUser(1)).rejects.toMatchObject({ code: 400 })
    await expect(mockUserService.setUserRole(1, 'viewer')).rejects.toMatchObject({ code: 400 })
  })

  it('引导超管账号不可被其他管理员删除或降级', async () => {
    setMockSession('admin')
    const second = await mockUserService.createUser({
      username: 'admin2',
      email: 'admin2@example.com',
      password: '123456',
      role_code: 'admin',
    })
    setMockSession('admin2')
    await expect(mockUserService.deleteUser(1)).rejects.toMatchObject({ code: 400 })
    await expect(mockUserService.setUserRole(1, 'viewer')).rejects.toMatchObject({ code: 400 })
    // 普通用户仍可由管理员正常删除
    await expect(mockUserService.deleteUser(5)).resolves.toBeUndefined()
    expect(second.role).toBe('admin')
  })

  it('管理员可设置他人身份，非法身份返回 400', async () => {
    setMockSession('admin')
    const updated = await mockUserService.setUserRole(5, 'operator')
    expect(updated.role).toBe('operator')
    await expect(
      mockUserService.setUserRole(5, 'developer' as unknown as 'viewer'),
    ).rejects.toMatchObject({ code: 400 })
  })

  it('未登录访问用户接口返回 401', async () => {
    await expect(mockUserService.getUsers()).rejects.toMatchObject({ code: 401 })
  })
})
