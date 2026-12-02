import { useCallback, useEffect, useState } from 'react'
import { Eye, Info, Search, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import Pagination from '@/components/Pagination'
import { rbacService, type RbacRole } from '@/services/rbac'
import { ROLE_LABELS } from '@/lib/rbac'

const PAGE_SIZE = 5

function RolePermissionsDialog({
  role, onClose,
}: {
  role: RbacRole | null
  onClose: () => void
}) {
  if (!role) return null
  const modules = role.permissions.reduce<Record<string, typeof role.permissions>>((acc, permission) => {
    const module = permission.code.split(':')[0]
    acc[module] = [...(acc[module] ?? []), permission]
    return acc
  }, {})

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <Card className="max-h-[80vh] w-full max-w-xl overflow-y-auto shadow-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" />
            {role.name} 的权限（只读）
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            共 {role.permissions.length} 个权限点。本期角色与权限由系统内置，不可编辑。
          </p>
          {Object.entries(modules).map(([module, permissions]) => (
            <div key={module} className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {module}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {permissions.map((permission) => (
                  <Badge key={permission.id} variant="outline" title={permission.description ?? undefined}>
                    {permission.code}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
          <div className="flex justify-end">
            <Button variant="outline" onClick={onClose}>关闭</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function SystemRoles() {
  const [roles, setRoles] = useState<RbacRole[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [detailRole, setDetailRole] = useState<RbacRole | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const res = await rbacService.getRoles({
        page,
        page_size: PAGE_SIZE,
        keyword: search || undefined,
      })
      setRoles(res.items)
      setTotal(res.total)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : '加载失败')
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => { void load() }, [load])

  const handleSearch = (value: string) => {
    setSearch(value)
    setPage(1)
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">角色管理</h1>
        <p className="text-muted-foreground mt-1">查看系统内置的三种身份及其权限范围</p>
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        本期角色为固定只读数据（admin / operator / viewer），不提供新建、编辑、删除与分配权限。
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">角色总数</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{total}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">当前页权限点总数</CardTitle></CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {roles.reduce((sum, role) => sum + role.permissions.length, 0)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="搜索角色名称、编码..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-9"
              aria-label="搜索角色"
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">ID</TableHead>
                <TableHead className="w-32">编码</TableHead>
                <TableHead>名称</TableHead>
                <TableHead>描述</TableHead>
                <TableHead className="w-20">用户数</TableHead>
                <TableHead className="w-20">权限数</TableHead>
                <TableHead className="w-28">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">加载中...</TableCell></TableRow>
              ) : loadError ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-red-500">{loadError}</TableCell></TableRow>
              ) : roles.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">暂无数据</TableCell></TableRow>
              ) : roles.map((role) => (
                <TableRow key={role.id}>
                  <TableCell className="text-muted-foreground text-sm">{role.id}</TableCell>
                  <TableCell><Badge variant="outline">{role.code}</Badge></TableCell>
                  <TableCell className="font-medium">{ROLE_LABELS[role.code] ?? role.name}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{role.description || '-'}</TableCell>
                  <TableCell>{role.user_count}</TableCell>
                  <TableCell>{role.permissions.length}</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" onClick={() => setDetailRole(role)}>
                      <Eye className="mr-1 h-4 w-4" />查看权限
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination page={page} total={total} pageSize={PAGE_SIZE} onChange={setPage} />
        </CardContent>
      </Card>

      <RolePermissionsDialog role={detailRole} onClose={() => setDetailRole(null)} />
    </div>
  )
}
