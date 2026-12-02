import { describe, expect, it } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthContext'
import { setMockSession } from '@/services/mock/auth'
import DashboardLayout from '@/layouts/DashboardLayout'
import RequirePermission from '@/components/RequirePermission'
import PermissionGate from '@/components/PermissionGate'
import SystemUsers from '@/pages/system/Users'
import SystemRoles from '@/pages/system/Roles'
import SystemPermissions from '@/pages/system/Permissions'
import AgentList from '@/pages/agent/List'
import ModelList from '@/pages/model/List'

function renderLayout() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<DashboardLayout />}>
            <Route index element={<div>HOME</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

function renderPage(ui: React.ReactNode) {
  return render(
    <AuthProvider>
      <MemoryRouter>{ui}</MemoryRouter>
    </AuthProvider>,
  )
}

describe('菜单按身份过滤', () => {
  it('管理员可见供应商管理，运营人员与只读用户不可见', async () => {
    setMockSession('admin')
    const adminView = renderLayout()
    await screen.findByText('admin')
    expect(screen.getByText('供应商管理')).toBeInTheDocument()
    adminView.unmount()

    setMockSession('operator')
    const operatorView = renderLayout()
    await screen.findByText('operator')
    expect(screen.queryByText('供应商管理')).not.toBeInTheDocument()
    expect(screen.getByText('Agent管理')).toBeInTheDocument()
    operatorView.unmount()

    setMockSession('viewer')
    renderLayout()
    await screen.findByText('viewer')
    expect(screen.queryByText('供应商管理')).not.toBeInTheDocument()
    expect(screen.getByText('系统管理')).toBeInTheDocument()
  })
})

describe('PermissionGate 与路由守卫', () => {
  it('按权限点显隐 UI', async () => {
    setMockSession('viewer')
    renderPage(
      <div>
        <PermissionGate code="agent:create"><span>CREATE</span></PermissionGate>
        <PermissionGate code="agent:list"><span>VIEW</span></PermissionGate>
      </div>,
    )
    await waitFor(() => expect(screen.getByText('VIEW')).toBeInTheDocument())
    expect(screen.queryByText('CREATE')).not.toBeInTheDocument()
  })

  it('只读用户访问创建路由被重定向到工作台', async () => {
    setMockSession('viewer')
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/agents/create']}>
          <Routes>
            <Route path="/" element={<div>DASHBOARD</div>} />
            <Route
              path="/agents/create"
              element={
                <RequirePermission code="agent:create">
                  <div>SECRET</div>
                </RequirePermission>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    )
    await screen.findByText('DASHBOARD')
    expect(screen.queryByText('SECRET')).not.toBeInTheDocument()
  })

  it('运营人员可进入需要写权限的路由', async () => {
    setMockSession('operator')
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/agents/create']}>
          <Routes>
            <Route path="/" element={<div>DASHBOARD</div>} />
            <Route
              path="/agents/create"
              element={
                <RequirePermission code="agent:create">
                  <div>SECRET</div>
                </RequirePermission>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    )
    await screen.findByText('SECRET')
  })

  it('运营人员访问供应商路由被重定向到工作台', async () => {
    setMockSession('operator')
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/models/providers']}>
          <Routes>
            <Route path="/" element={<div>DASHBOARD</div>} />
            <Route
              path="/models/providers"
              element={
                <RequirePermission code="provider:list">
                  <div>PROVIDERS</div>
                </RequirePermission>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    )
    await screen.findByText('DASHBOARD')
    expect(screen.queryByText('PROVIDERS')).not.toBeInTheDocument()
  })
})

describe('用户管理页', () => {
  it('只读用户看到身份列但没有写入口', async () => {
    setMockSession('viewer')
    renderPage(<SystemUsers />)
    await screen.findByText('zhangsan')

    expect(screen.queryByRole('button', { name: /添加用户/ })).not.toBeInTheDocument()
    expect(screen.queryAllByTitle('删除')).toHaveLength(0)
    expect(screen.queryAllByTitle('设置身份')).toHaveLength(0)
    expect(screen.getByText(/仅有查看权限/)).toBeInTheDocument()
    expect(screen.getAllByText('管理员').length).toBeGreaterThan(0)
    expect(screen.getAllByText('运营人员').length).toBeGreaterThan(0)
    expect(screen.getAllByText('只读用户').length).toBeGreaterThan(0)
  })

  it('运营人员同样只有查看权限', async () => {
    setMockSession('operator')
    renderPage(<SystemUsers />)
    await screen.findByText('zhangsan')
    expect(screen.queryByRole('button', { name: /添加用户/ })).not.toBeInTheDocument()
    expect(screen.getByText(/仅有查看权限/)).toBeInTheDocument()
  })

  it('管理员可创建用户且身份默认只读用户', async () => {
    setMockSession('admin')
    renderPage(<SystemUsers />)
    await screen.findByText('zhangsan')

    await userEvent.click(screen.getByRole('button', { name: /添加用户/ }))
    const combobox = await screen.findByRole('combobox')
    expect(combobox).toHaveTextContent('只读用户')

    await userEvent.type(screen.getByLabelText('用户名'), 'newuser')
    await userEvent.type(screen.getByLabelText('邮箱'), 'newuser@example.com')
    await userEvent.type(screen.getByLabelText('初始密码'), '123456')
    await userEvent.click(screen.getByRole('button', { name: '创建' }))

    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: '添加用户' })).not.toBeInTheDocument(),
    )
  })

  it('管理员不能删除自己（按钮禁用）', async () => {
    setMockSession('admin')
    renderPage(<SystemUsers />)
    await screen.findByText('admin')
    const selfBadge = await screen.findByText('我')
    expect(selfBadge).toBeInTheDocument()
    const disabledButtons = screen.getAllByTitle('当前目标不可删除')
    expect(disabledButtons.some((button) => (button as HTMLButtonElement).disabled)).toBe(true)
  })
})

describe('角色与权限页收缩为只读', () => {
  it('角色页没有新建、编辑、删除入口', async () => {
    setMockSession('viewer')
    renderPage(<SystemRoles />)
    await screen.findByText('运营人员')
    expect(screen.queryByRole('button', { name: /创建角色/ })).not.toBeInTheDocument()
    expect(screen.queryAllByTitle('编辑')).toHaveLength(0)
    expect(screen.queryAllByTitle('删除')).toHaveLength(0)
    expect(screen.getAllByRole('button', { name: /查看权限/ }).length).toBeGreaterThan(0)
  })

  it('权限页没有新建、编辑、删除入口且共 38 条', async () => {
    setMockSession('viewer')
    renderPage(<SystemPermissions />)
    await screen.findByText('agent:create')
    expect(screen.queryByRole('button', { name: /创建权限/ })).not.toBeInTheDocument()
    expect(screen.queryAllByTitle('编辑')).toHaveLength(0)
    const totalCard = screen.getByText('权限总数').closest('[data-slot="card"]')
    expect(totalCard).not.toBeNull()
    expect(within(totalCard as HTMLElement).getByText('38')).toBeInTheDocument()
  })
})

describe('业务页面写按钮按权限隐藏', () => {
  it('只读用户看不到 Agent 与模型写按钮', async () => {
    setMockSession('viewer')
    const agentView = renderPage(<AgentList />)
    await screen.findByText('客服助手')
    expect(screen.queryByRole('button', { name: /新建Agent/ })).not.toBeInTheDocument()
    agentView.unmount()

    renderPage(<ModelList />)
    await screen.findByText('GPT-4o')
    expect(screen.queryByRole('button', { name: /添加模型/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /供应商管理/ })).not.toBeInTheDocument()
  })

  it('运营人员可写业务模块但看不到供应商入口', async () => {
    setMockSession('operator')
    const agentView = renderPage(<AgentList />)
    await screen.findByText('客服助手')
    expect(screen.getByRole('button', { name: /新建Agent/ })).toBeInTheDocument()
    expect(screen.getAllByTitle('删除').length).toBeGreaterThan(0)
    agentView.unmount()

    renderPage(<ModelList />)
    await screen.findByText('GPT-4o')
    expect(screen.getByRole('button', { name: /添加模型/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /供应商管理/ })).not.toBeInTheDocument()
  })
})
