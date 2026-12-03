import { useCallback, useEffect, useMemo, useState } from 'react'
import { Info, Plus, Search, ShieldCheck, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import Pagination from '@/components/Pagination'
import PermissionGate from '@/components/PermissionGate'
import { useAuth } from '@/contexts/AuthContext'
import { userService, type SystemUser } from '@/services/users'
import {
  ROLE_CODES, ROLE_DESCRIPTIONS, ROLE_LABELS, type RoleCode,
} from '@/lib/rbac'

const PAGE_SIZE = 5
const ADMIN_COUNT_PAGE_SIZE = 100

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : '操作失败'
}

// 后端 PageParams 的 page_size 上限为 100，逐页拉取以统计管理员数量
async function fetchAllUsers(): Promise<SystemUser[]> {
  const first = await userService.getUsers({ page: 1, page_size: ADMIN_COUNT_PAGE_SIZE })
  const all = [...first.items]
  const totalPages = Math.ceil(first.total / ADMIN_COUNT_PAGE_SIZE)
  if (totalPages > 1) {
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, index) =>
        userService.getUsers({ page: index + 2, page_size: ADMIN_COUNT_PAGE_SIZE }),
      ),
    )
    rest.forEach((result) => all.push(...result.items))
  }
  return all
}

function RoleBadge({ role }: { role: RoleCode | null }) {
  if (!role) return <Badge variant="outline">未分配</Badge>
  const variant = role === 'admin' ? 'default' : role === 'operator' ? 'secondary' : 'outline'
  return <Badge variant={variant}>{ROLE_LABELS[role]}</Badge>
}

function isAdminUser(user: SystemUser): boolean {
  return user.role === 'admin' || user.is_superuser
}

// ---- 创建用户弹窗 ----
function CreateUserDialog({
  open, onClose, onCreated,
}: {
  open: boolean
  onClose: () => void
  onCreated: () => void
}) {
  const [form, setForm] = useState<{
    username: string
    email: string
    password: string
    role: RoleCode
  }>({ username: '', email: '', password: '', role: 'viewer' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setForm({ username: '', email: '', password: '', role: 'viewer' })
      setError('')
    }
  }, [open])

  const set = (key: 'username' | 'email' | 'password') => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.username.trim() || !form.email.trim() || !form.password) {
      setError('请填写所有字段')
      return
    }
    if (!form.role) {
      setError('必须指定身份')
      return
    }
    setLoading(true)
    setError('')
    try {
      await userService.createUser({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        role_code: form.role,
      })
      onCreated()
      onClose()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader><CardTitle>添加用户</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="new-username">用户名</Label>
              <Input id="new-username" value={form.username} onChange={set('username')} disabled={loading} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="new-email">邮箱</Label>
              <Input id="new-email" type="email" value={form.email} onChange={set('email')} disabled={loading} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="new-password">初始密码</Label>
              <Input id="new-password" type="password" value={form.password} onChange={set('password')} disabled={loading} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="new-role">身份</Label>
              <Select
                value={form.role}
                onValueChange={(value) => setForm((prev) => ({ ...prev, role: value as RoleCode }))}
                disabled={loading}
              >
                <SelectTrigger id="new-role" className="w-full">
                  <SelectValue placeholder="请选择身份" />
                </SelectTrigger>
                <SelectContent>
                  {ROLE_CODES.map((role) => (
                    <SelectItem key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                默认只读用户；创建运营人员或管理员需主动切换。
              </p>
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose} disabled={loading}>取消</Button>
              <Button type="submit" disabled={loading}>{loading ? '创建中...' : '创建'}</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

// ---- 设置身份弹窗 ----
function SetRoleDialog({
  open, target, blockedReason, onClose, onSaved,
}: {
  open: boolean
  target: SystemUser | null
  blockedReason: string | null
  onClose: () => void
  onSaved: () => void
}) {
  const [role, setRole] = useState<RoleCode>('viewer')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open && target) {
      setRole(target.role ?? 'viewer')
      setError('')
    }
  }, [open, target])

  const handleSave = async () => {
    if (!target) return
    setLoading(true)
    setError('')
    try {
      await userService.setUserRole(target.id, role)
      onSaved()
      onClose()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  if (!open || !target) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader>
          <CardTitle>设置身份 — {target.username}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            {ROLE_CODES.map((item) => (
              <label
                key={item}
                className={`
                  flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors
                  ${role === item ? 'border-blue-500 bg-blue-50/60' : 'border-gray-200 hover:bg-gray-50'}
                  ${blockedReason ? 'cursor-not-allowed opacity-60' : ''}
                `}
              >
                <input
                  type="radio"
                  name="target-role"
                  className="mt-1"
                  value={item}
                  checked={role === item}
                  disabled={Boolean(blockedReason) || loading}
                  onChange={() => setRole(item)}
                />
                <span>
                  <span className="block text-sm font-medium">{ROLE_LABELS[item]}</span>
                  <span className="block text-xs text-muted-foreground">{ROLE_DESCRIPTIONS[item]}</span>
                </span>
              </label>
            ))}
          </div>
          {blockedReason && (
            <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-700">{blockedReason}</p>
          )}
          {error && <p className="text-sm text-red-500">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={loading}>取消</Button>
            <Button onClick={handleSave} disabled={loading || Boolean(blockedReason)}>
              {loading ? '保存中...' : '保存'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ---- 主页面 ----
export default function SystemUsers() {
  const { user: currentUser, hasPermission } = useAuth()
  const [users, setUsers] = useState<SystemUser[]>([])
  const [total, setTotal] = useState(0)
  const [adminCount, setAdminCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [createOpen, setCreateOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<SystemUser | null>(null)
  const [roleOpen, setRoleOpen] = useState(false)
  const [roleTarget, setRoleTarget] = useState<SystemUser | null>(null)

  const canCreate = hasPermission('user:create')
  const canDelete = hasPermission('user:delete')
  const canAssignRole = hasPermission('user:assign_role')
  const readOnly = !canCreate && !canDelete && !canAssignRole

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const [pageRes, allUsers] = await Promise.all([
        userService.getUsers({ page, page_size: PAGE_SIZE, keyword: search || undefined }),
        fetchAllUsers(),
      ])
      setUsers(pageRes.items)
      setTotal(pageRes.total)
      setAdminCount(allUsers.filter(isAdminUser).length)
    } catch (err) {
      setLoadError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => { void load() }, [load])

  const handleSearch = (value: string) => {
    setSearch(value)
    setPage(1)
  }

  const isSelf = useCallback(
    (target: SystemUser) => currentUser?.id === target.id,
    [currentUser],
  )

  const isLastAdmin = useCallback(
    (target: SystemUser) => isAdminUser(target) && adminCount <= 1,
    [adminCount],
  )

  const deleteBlockedReason = useMemo(() => {
    if (!deleteTarget) return null
    if (isSelf(deleteTarget)) return '不能删除自己'
    if (deleteTarget.is_superuser) return '引导超管账号不可删除'
    if (isLastAdmin(deleteTarget)) return '系统必须至少保留一个管理员'
    return null
  }, [deleteTarget, isSelf, isLastAdmin])

  const roleBlockedReason = useMemo(() => {
    if (!roleTarget) return null
    if (isSelf(roleTarget)) return '不能修改自己的身份'
    if (roleTarget.is_superuser) return '引导超管账号不可降级'
    if (isLastAdmin(roleTarget)) return '系统必须至少保留一个管理员'
    return null
  }, [roleTarget, isSelf, isLastAdmin])

  const handleDelete = async () => {
    if (!deleteTarget || deleteBlockedReason) return
    try {
      await userService.deleteUser(deleteTarget.id)
      await load()
    } catch (err) {
      setLoadError(errorMessage(err))
    } finally {
      setDeleteOpen(false)
      setDeleteTarget(null)
    }
  }

  const activeCount = users.filter((item) => item.is_active).length

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">用户管理</h1>
          <p className="text-muted-foreground mt-1">管理用户账号与唯一身份</p>
        </div>
        <PermissionGate code="user:create">
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />添加用户
          </Button>
        </PermissionGate>
      </div>

      {readOnly && (
        <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          当前身份对用户管理仅有查看权限，创建、删除与设置身份入口已隐藏。
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">总用户数</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{total}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">管理员</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-blue-600">{adminCount}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">本页活跃用户</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold text-green-600">{activeCount}</div></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="搜索用户名、邮箱..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-9"
              aria-label="搜索用户"
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">ID</TableHead>
                <TableHead>用户名</TableHead>
                <TableHead>邮箱</TableHead>
                <TableHead className="w-36">身份</TableHead>
                <TableHead className="w-24">状态</TableHead>
                <TableHead className="w-28">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">加载中...</TableCell></TableRow>
              ) : loadError ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-red-500">{loadError}</TableCell></TableRow>
              ) : users.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">暂无数据</TableCell></TableRow>
              ) : users.map((row) => {
                const self = isSelf(row)
                const lastAdmin = isLastAdmin(row)
                const deleteDisabled = !canDelete || self || row.is_superuser || lastAdmin
                const roleDisabled = !canAssignRole || self || row.is_superuser || lastAdmin
                return (
                  <TableRow key={row.id}>
                    <TableCell className="text-muted-foreground text-sm">{row.id}</TableCell>
                    <TableCell className="font-medium">
                      <span className="flex items-center gap-2">
                        {row.username}
                        {self && <Badge variant="outline" className="text-[10px]">我</Badge>}
                      </span>
                    </TableCell>
                    <TableCell>{row.email}</TableCell>
                    <TableCell>
                      <span className="flex flex-wrap items-center gap-1.5">
                        <RoleBadge role={row.role} />
                        {row.is_superuser && <Badge variant="destructive" className="text-[10px]">超管</Badge>}
                        {lastAdmin && <Badge variant="outline" className="text-[10px]">最后管理员</Badge>}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={row.is_active ? 'default' : 'secondary'}>
                        {row.is_active ? '活跃' : '停用'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {canAssignRole || canDelete ? (
                        <div className="flex items-center gap-1">
                          {canAssignRole && (
                            <Button
                              variant="ghost"
                              size="sm"
                              title={roleDisabled ? '当前目标不可设置身份' : '设置身份'}
                              disabled={roleDisabled}
                              onClick={() => { setRoleTarget(row); setRoleOpen(true) }}
                            >
                              <ShieldCheck className="h-4 w-4" />
                            </Button>
                          )}
                          {canDelete && (
                            <Button
                              variant="ghost"
                              size="sm"
                              title={deleteDisabled ? '当前目标不可删除' : '删除'}
                              disabled={deleteDisabled}
                              onClick={() => { setDeleteTarget(row); setDeleteOpen(true) }}
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">只读</span>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          <Pagination page={page} total={total} pageSize={PAGE_SIZE} onChange={setPage} />
        </CardContent>
      </Card>

      <CreateUserDialog open={createOpen} onClose={() => setCreateOpen(false)} onCreated={load} />
      <SetRoleDialog
        open={roleOpen}
        target={roleTarget}
        blockedReason={roleBlockedReason}
        onClose={() => setRoleOpen(false)}
        onSaved={load}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteBlockedReason
                ? deleteBlockedReason
                : `确定要删除用户「${deleteTarget?.username}」吗？此操作无法撤销。`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={Boolean(deleteBlockedReason)}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
