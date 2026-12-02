import type { RoleCode } from '@/lib/rbac'

/** 前端统一的用户视图（真实后端与 Mock 共用）。 */
export interface SystemUser {
  id: number
  username: string
  email: string
  is_active: boolean
  is_superuser: boolean
  role: RoleCode | null
}

export interface UserPage {
  items: SystemUser[]
  total: number
  page: number
  page_size: number
}

export interface UserQuery {
  page?: number
  page_size?: number
  keyword?: string
}

export interface CreateUserPayload {
  username: string
  email: string
  password: string
  role_code: RoleCode
}

export interface UserService {
  getUsers(query?: UserQuery): Promise<UserPage>
  getUser(id: number): Promise<SystemUser>
  createUser(payload: CreateUserPayload): Promise<SystemUser>
  setUserRole(id: number, roleCode: RoleCode): Promise<SystemUser>
  deleteUser(id: number): Promise<void>
}
