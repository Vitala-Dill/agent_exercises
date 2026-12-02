import type { RoleCode } from '@/lib/rbac'

export interface RbacPermission {
  id: number
  code: string
  name: string
  description: string | null
}

export interface RbacRole {
  id: number
  code: RoleCode
  name: string
  description: string | null
  permissions: RbacPermission[]
  user_count: number
}

export interface RbacPage<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}

export interface RbacQuery {
  page?: number
  page_size?: number
  keyword?: string
}

export interface RbacService {
  getRoles(query?: RbacQuery): Promise<RbacPage<RbacRole>>
  getPermissions(query?: RbacQuery): Promise<RbacPage<RbacPermission>>
}
