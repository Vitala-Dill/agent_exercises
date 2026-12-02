import {
  PERMISSION_CATALOG,
  ROLE_CODES,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  ROLE_PERMISSION_SETS,
  type RoleCode,
} from '@/lib/rbac'
import { getMockUserRecords } from './data/rbac-users'
import { assertMockPermission } from './users'
import type {
  RbacPage,
  RbacPermission,
  RbacQuery,
  RbacRole,
  RbacService,
} from '../types/rbac'

const ALL_PERMISSIONS: RbacPermission[] = PERMISSION_CATALOG.map((item, index) => ({
  id: index + 1,
  code: item.code,
  name: item.name,
  description: item.description,
}))

function paginate<T>(items: T[], query?: RbacQuery): RbacPage<T> {
  const page = Math.max(1, query?.page ?? 1)
  const pageSize = Math.max(1, query?.page_size ?? 10)
  const start = (page - 1) * pageSize
  return {
    items: items.slice(start, start + pageSize),
    total: items.length,
    page,
    page_size: pageSize,
  }
}

function buildRoles(): RbacRole[] {
  return ROLE_CODES.map((code: RoleCode, index) => ({
    id: index + 1,
    code,
    name: ROLE_LABELS[code],
    description: ROLE_DESCRIPTIONS[code],
    permissions: ALL_PERMISSIONS.filter((permission) =>
      ROLE_PERMISSION_SETS[code].has(permission.code),
    ),
    user_count: getMockUserRecords().filter((user) => user.role === code).length,
  }))
}

export const mockRbacService: RbacService = {
  async getRoles(query?: RbacQuery): Promise<RbacPage<RbacRole>> {
    assertMockPermission('role:list')
    const keyword = query?.keyword?.trim().toLowerCase()
    const roles = buildRoles().filter(
      (role) =>
        !keyword ||
        role.code.includes(keyword) ||
        role.name.toLowerCase().includes(keyword) ||
        (role.description ?? '').toLowerCase().includes(keyword),
    )
    return paginate(roles, query)
  },

  async getPermissions(query?: RbacQuery): Promise<RbacPage<RbacPermission>> {
    assertMockPermission('permission:list')
    const keyword = query?.keyword?.trim().toLowerCase()
    const permissions = ALL_PERMISSIONS.filter(
      (permission) =>
        !keyword ||
        permission.code.toLowerCase().includes(keyword) ||
        permission.name.toLowerCase().includes(keyword),
    )
    return paginate(permissions, query)
  },
}
