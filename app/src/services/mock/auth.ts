import { tokenStorage } from '../api/client'
import type { CurrentUser, LoginRequest, TokenResponse, CaptchaResponse } from '../types/auth'
import {
  findMockUserById,
  findMockUserByUsername,
  toCurrentUser,
} from './data/rbac-users'

export const MOCK_SESSION_KEY = 'mock_session_user_id'

function persistSession(userId: number) {
  localStorage.setItem(MOCK_SESSION_KEY, String(userId))
}

/** Mock 模式下直接切换登录身份，供演示与测试使用。 */
export function setMockSession(username: string): CurrentUser {
  const record = findMockUserByUsername(username)
  if (!record) throw new Error('用户不存在')
  tokenStorage.set(`mock-token-${record.id}`)
  persistSession(record.id)
  return toCurrentUser(record)
}

export const mockAuthService = {
  async getCaptcha(): Promise<CaptchaResponse> {
    await new Promise((resolve) => setTimeout(resolve, 120))
    // 返回固定 key，mock 模式下验证码由登录页本地校验
    return { key: 'mock-captcha-key', image: '' }
  },

  async login(data: LoginRequest): Promise<TokenResponse> {
    await new Promise((resolve) => setTimeout(resolve, 300))
    if (!data.username || !data.password) throw new Error('请输入用户名和密码')

    const record = findMockUserByUsername(data.username)
    if (!record || record.password !== data.password) throw new Error('用户名或密码错误')
    if (!record.is_active) throw new Error('账号已被禁用')

    const token = `mock-token-${record.id}`
    tokenStorage.set(token)
    persistSession(record.id)
    return { access_token: token, token_type: 'bearer' }
  },

  async getMe(): Promise<CurrentUser> {
    const rawId = localStorage.getItem(MOCK_SESSION_KEY)
    const record = rawId ? findMockUserById(Number(rawId)) : undefined
    if (!record) throw new Error('登录状态已失效')
    return toCurrentUser(record)
  },

  logout() {
    tokenStorage.remove()
    localStorage.removeItem(MOCK_SESSION_KEY)
    localStorage.removeItem('user')
  },

  isLoggedIn(): boolean {
    return !!tokenStorage.get()
  },
}
