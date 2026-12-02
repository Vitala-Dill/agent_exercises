import { apiClient } from './client'
import { isRoleCode, type RoleCode } from '@/lib/rbac'
import type {
  CreateUserPayload,
  SystemUser,
  UserPage,
  UserQuery,
  UserService,
} from '../types/user'

interface RawUser {
  id: number
  username: string
  email: string
  is_active: boolean
  is_superuser?: boolean
  role?: unknown
  role_code?: unknown
  roles?: { code?: unknown }[]
}

function pickRole(raw: RawUser): RoleCode | null {
  const candidates: unknown[] = [raw.role, raw.role_code, raw.roles?.[0]?.code]
  for (const candidate of candidates) {
    if (isRoleCode(candidate)) return candidate
    if (candidate && typeof candidate === 'object' && isRoleCode((candidate as { code?: unknown }).code)) {
      return (candidate as { code: RoleCode }).code
    }
  }
  return null
}

function toSystemUser(raw: RawUser): SystemUser {
  return {
    id: raw.id,
    username: raw.username,
    email: raw.email,
    is_active: raw.is_active !== false,
    is_superuser: Boolean(raw.is_superuser),
    role: pickRole(raw),
  }
}

export const apiUserService: UserService = {
  async getUsers(query?: UserQuery): Promise<UserPage> {
    const res = await apiClient.get<{ items: RawUser[]; total: number; page: number; page_size: number }>(
      '/users/search',
      { params: query as Record<string, unknown> },
    )
    return {
      items: res.items.map(toSystemUser),
      total: res.total,
      page: res.page,
      page_size: res.page_size,
    }
  },

  async getUser(id: number): Promise<SystemUser> {
    return toSystemUser(await apiClient.get<RawUser>(`/users/${id}`))
  },

  async createUser(payload: CreateUserPayload): Promise<SystemUser> {
    return toSystemUser(await apiClient.post<RawUser>('/users', payload))
  },

  async setUserRole(id: number, roleCode: RoleCode): Promise<SystemUser> {
    return toSystemUser(
      await apiClient.put<RawUser>(`/users/${id}/role`, { role_code: roleCode }),
    )
  },

  async deleteUser(id: number): Promise<void> {
    await apiClient.delete(`/users/${id}`)
  },
}
