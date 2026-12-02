import { apiClient } from './client'
import { isRoleCode, type RoleCode } from '@/lib/rbac'
import type {
  RbacPage,
  RbacPermission,
  RbacQuery,
  RbacRole,
  RbacService,
} from '../types/rbac'

interface RawPermission {
  id: number
  code: string
  name: string
  description?: string | null
}

interface RawRole {
  id: number
  code: string
  name: string
  description?: string | null
  permissions?: RawPermission[]
}

function toPermission(raw: RawPermission): RbacPermission {
  return {
    id: raw.id,
    code: raw.code,
    name: raw.name,
    description: raw.description ?? null,
  }
}

function toRole(raw: RawRole): RbacRole | null {
  if (!isRoleCode(raw.code)) return null
  return {
    id: raw.id,
    code: raw.code as RoleCode,
    name: raw.name,
    description: raw.description ?? null,
    permissions: (raw.permissions ?? []).map(toPermission),
    user_count: 0,
  }
}

export const apiRbacService: RbacService = {
  async getRoles(query?: RbacQuery): Promise<RbacPage<RbacRole>> {
    const res = await apiClient.get<{ items: RawRole[]; total: number; page: number; page_size: number }>(
      '/roles/search',
      { params: query as Record<string, unknown> },
    )
    return {
      items: res.items.map(toRole).filter((role): role is RbacRole => role !== null),
      total: res.total,
      page: res.page,
      page_size: res.page_size,
    }
  },

  async getPermissions(query?: RbacQuery): Promise<RbacPage<RbacPermission>> {
    const res = await apiClient.get<{ items: RawPermission[]; total: number; page: number; page_size: number }>(
      '/permissions/search',
      { params: query as Record<string, unknown> },
    )
    return {
      items: res.items.map(toPermission),
      total: res.total,
      page: res.page,
      page_size: res.page_size,
    }
  },
}
