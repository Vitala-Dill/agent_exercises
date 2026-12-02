import type { RoleCode } from '@/lib/rbac'

/** 登录后当前用户：身份与权限集合由 GET /users/me 返回。 */
export interface CurrentUser {
  id: number
  username: string
  email: string
  is_active: boolean
  is_superuser: boolean
  role: RoleCode | null
  permissions: string[]
}

export interface LoginRequest {
  username: string
  password: string
  captcha_key: string
  captcha_code: string
}

export interface TokenResponse {
  access_token: string
  token_type: string
}

export interface CaptchaResponse {
  key: string
  image: string
}
