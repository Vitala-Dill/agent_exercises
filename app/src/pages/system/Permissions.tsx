import { useCallback, useEffect, useState } from 'react'
import { Info, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import Pagination from '@/components/Pagination'
import { rbacService, type RbacPermission } from '@/services/rbac'
import { PERMISSION_MODULE_LABELS, type PermissionModule } from '@/lib/rbac'

const PAGE_SIZE = 10

const MODULE_COLORS: Record<string, string> = {
  user: 'bg-red-100 text-red-700',
  role: 'bg-rose-100 text-rose-700',
  permission: 'bg-pink-100 text-pink-700',
  agent: 'bg-blue-100 text-blue-700',
  model: 'bg-purple-100 text-purple-700',
  prompt: 'bg-yellow-100 text-yellow-700',
  knowledge: 'bg-green-100 text-green-700',
  tool: 'bg-orange-100 text-orange-700',
  provider: 'bg-cyan-100 text-cyan-700',
}

function moduleOf(code: string): string {
  return code.split(':')[0] || code
}

function ModuleBadge({ code }: { code: string }) {
  const module = moduleOf(code)
  const label = PERMISSION_MODULE_LABELS[module as PermissionModule] ?? module
  const cls = MODULE_COLORS[module] ?? 'bg-gray-100 text-gray-700'
  return <span className={`px-2 py-0.5 rounded text-xs font-medium ${cls}`}>{label}</span>
}

export default function SystemPermissions() {
  const [permissions, setPermissions] = useState<RbacPermission[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const res = await rbacService.getPermissions({
        page,
        page_size: PAGE_SIZE,
        keyword: search || undefined,
      })
      setPermissions(res.items)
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

  const moduleStats = permissions.reduce<Record<string, number>>((acc, permission) => {
    const module = moduleOf(permission.code)
    acc[module] = (acc[module] ?? 0) + 1
    return acc
  }, {})

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">权限管理</h1>
        <p className="text-muted-foreground mt-1">查看系统内置的显式权限点目录</p>
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        权限点由系统初始化，采用「模块:操作」编码，不使用通配符；本期不提供新建、编辑与删除入口。
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">权限总数</CardTitle></CardHeader>
          <CardContent><div className="text-2xl font-bold">{total}</div></CardContent>
        </Card>
        {Object.entries(moduleStats).slice(0, 3).map(([module, count]) => (
          <Card key={module}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                {PERMISSION_MODULE_LABELS[module as PermissionModule] ?? module}
              </CardTitle>
            </CardHeader>
            <CardContent><div className="text-2xl font-bold">{count}</div></CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="搜索权限编码、名称..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-9"
              aria-label="搜索权限"
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">ID</TableHead>
                <TableHead className="w-32">模块</TableHead>
                <TableHead>权限编码</TableHead>
                <TableHead>权限名称</TableHead>
                <TableHead>描述</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">加载中...</TableCell></TableRow>
              ) : loadError ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-red-500">{loadError}</TableCell></TableRow>
              ) : permissions.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">暂无数据</TableCell></TableRow>
              ) : permissions.map((permission) => (
                <TableRow key={permission.id}>
                  <TableCell className="text-muted-foreground text-sm">{permission.id}</TableCell>
                  <TableCell><ModuleBadge code={permission.code} /></TableCell>
                  <TableCell>
                    <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{permission.code}</code>
                  </TableCell>
                  <TableCell className="font-medium">{permission.name}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{permission.description || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination page={page} total={total} pageSize={PAGE_SIZE} onChange={setPage} />
        </CardContent>
      </Card>
    </div>
  )
}
