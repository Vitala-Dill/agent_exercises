import { API_BASE } from '../config'
import { apiClient, tokenStorage } from './client'
import { PERMISSION_CODES, isRoleCode, permissionsForRole, type RoleCode } from '@/lib/rbac'
import type { CurrentUser, LoginRequest, TokenResponse, CaptchaResponse } from '../types/auth'

export type { LoginRequest, TokenResponse, CaptchaResponse, CurrentUser } from '../types/auth'

const RAW_BASE = API_BASE

async function rawPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${RAW_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const json = await res.json().catch(() => null)
  if (!res.ok || (json?.code !== undefined && json.code !== 200 && json.code !== 0)) {
    throw new Error(json?.message || '请求失败')
  }
  return json?.data !== undefined ? (json.data as T) : (json as T)
}

async function rawGet<T>(path: string): Promise<T> {
  const res = await fetch(`${RAW_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
  })
  const json = await res.json().catch(() => null)
  if (!res.ok) throw new Error(json?.message || '请求失败')
  return json?.data !== undefined ? (json.data as T) : (json as T)
}

function normalizeRole(raw: unknown): RoleCode | null {
  if (isRoleCode(raw)) return raw
  if (raw && typeof raw === 'object') {
    const code = (raw as { code?: unknown }).code
    if (isRoleCode(code)) return code
  }
  return null
}

/** 将 /users/me 的多种后端返回形态归一为 CurrentUser。 */
export function normalizeCurrentUser(payload: unknown): CurrentUser {
  const data = (payload ?? {}) as Record<string, unknown>
  const roles = Array.isArray(data.roles) ? data.roles : []
  const role =
    normalizeRole(data.role) ??
    normalizeRole(data.role_code) ??
    normalizeRole(roles[0])

  const isSuperuser = Boolean(data.is_superuser)
  const rawPermissions = Array.isArray(data.permissions) ? data.permissions : null
  const permissions = isSuperuser
    ? [...PERMISSION_CODES]
    : rawPermissions
      ? rawPermissions.filter((item): item is string => typeof item === 'string')
      : [...permissionsForRole(role)]

  return {
    id: Number(data.id ?? 0),
    username: String(data.username ?? ''),
    email: String(data.email ?? ''),
    is_active: data.is_active !== false,
    is_superuser: isSuperuser,
    role,
    permissions,
  }
}

export const apiAuthService = {
  async getCaptcha(): Promise<CaptchaResponse> {
    return rawGet<CaptchaResponse>('/captcha')
  },

  async login(data: LoginRequest): Promise<TokenResponse> {
    const result = await rawPost<TokenResponse>('/auth/login', data)
    tokenStorage.set(result.access_token)
    return result
  },

  async getMe(): Promise<CurrentUser> {
    const payload = await apiClient.get<unknown>('/users/me')
    return normalizeCurrentUser(payload)
  },

  logout() {
    tokenStorage.remove()
    localStorage.removeItem('user')
  },

  isLoggedIn(): boolean {
    return !!tokenStorage.get()
  },
}
