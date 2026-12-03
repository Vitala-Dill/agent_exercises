/**
 * 前端服务层 ↔ 真实后端联调测试。
 *
 * 默认跳过；提供 VITE_LIVE_API_TOKEN（管理员 JWT）后执行：
 *   VITE_LIVE_API_TOKEN=<jwt> npm test
 *
 * 需要先启动后端（默认 http://localhost:8080）并完成 init_data。
 */
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { tokenStorage } from '@/services/api/client'
import { apiUserService } from '@/services/api/users'
import { apiRbacService } from '@/services/api/rbac'
import { apiAgentService } from '@/services/api/agent'
import { AuthProvider } from '@/contexts/AuthContext'
import SystemUsers from '@/pages/system/Users'

const token = import.meta.env.VITE_LIVE_API_TOKEN as string | undefined
const live = token ? describe : describe.skip

live('前端服务层联调真实后端', () => {
  // setup.ts 的 beforeEach 会清空 localStorage，因此每个用例前重新写入 token
  beforeEach(() => {
    tokenStorage.set(token as string)
  })

  afterAll(() => {
    tokenStorage.remove()
  })

  it('用户分页接口返回前端所需身份字段', async () => {
    const page = await apiUserService.getUsers({ page: 1, page_size: 5 })
    expect(page.items.length).toBeGreaterThan(0)
    expect(page.total).toBeGreaterThanOrEqual(page.items.length)
    const admin = page.items.find((item) => item.username === 'admin')
    expect(admin?.role).toBe('admin')
    expect(typeof page.items[0].is_superuser).toBe('boolean')
  })

  it('角色与权限目录为三种身份、38 个权限点', async () => {
    const roles = await apiRbacService.getRoles({ page: 1, page_size: 10 })
    expect(roles.total).toBe(3)
    const counts = Object.fromEntries(roles.items.map((role) => [role.code, role.permissions.length]))
    expect(counts).toEqual({ admin: 38, operator: 29, viewer: 8 })

    const permissions = await apiRbacService.getPermissions({ page: 1, page_size: 100 })
    expect(permissions.total).toBe(38)
  })

  it('业务模块列表接口可访问', async () => {
    const agents = await apiAgentService.getAgents({ page: 1, page_size: 5 })
    expect(Array.isArray(agents.items)).toBe(true)
    expect(typeof agents.total).toBe('number')
    expect(agents.page).toBe(1)
  })

  it('用户管理页使用真实 /users/me 与 /users/search 渲染', async () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <SystemUsers />
        </MemoryRouter>
      </AuthProvider>,
    )
    expect(await screen.findByText('admin')).toBeInTheDocument()
    expect(screen.getByText('用户管理')).toBeInTheDocument()
  })
})
