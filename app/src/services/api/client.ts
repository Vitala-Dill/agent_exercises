import { API_BASE } from '../config'
import { toast } from '@/lib/toast'

// Token 管理
export const tokenStorage = {
  get: () => localStorage.getItem('access_token'),
  set: (token: string) => localStorage.setItem('access_token', token),
  remove: () => localStorage.removeItem('access_token'),
}

export class ApiError extends Error {
  code: number
  constructor(message: string, code: number) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

function redirectToLogin(): void {
  tokenStorage.remove()
  localStorage.removeItem('user')
  if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
    window.location.href = '/login'
  }
}

class ApiClient {
  private baseUrl: string

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    const token = tokenStorage.get()
    if (token) headers['Authorization'] = `Bearer ${token}`
    return headers
  }

  private async handleResponse<T>(res: Response): Promise<T> {
    if (res.status === 401) {
      redirectToLogin()
      throw new ApiError('未登录或 token 已过期', 401)
    }
    if (res.status === 204) return undefined as T

    const json = await res.json().catch(() => null)

    if (!res.ok) {
      throw new ApiError(json?.message || `API Error: ${res.status}`, res.status)
    }

    const code = json?.code
    if (code !== undefined && code !== 200 && code !== 0) {
      // 后端业务异常统一返回 HTTP 200，需识别响应体业务码
      if (code === 401) {
        redirectToLogin()
        throw new ApiError(json?.message || '未登录或 token 已过期', 401)
      }
      if (code === 403) {
        toast.error(json?.message || '无权限执行该操作')
        throw new ApiError(json?.message || '无权限执行该操作', 403)
      }
      throw new ApiError(json?.message || '请求失败', code)
    }

    return json?.data !== undefined ? (json.data as T) : (json as T)
  }

  async get<T>(
    path: string,
    options?: { params?: Record<string, unknown>; responseType?: 'json' | 'blob' },
  ): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`)
    if (options?.params) {
      Object.entries(options.params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.set(key, String(value))
        }
      })
    }
    const res = await fetch(url.toString(), { headers: this.getHeaders() })
    if (options?.responseType === 'blob') {
      if (res.status === 401) {
        redirectToLogin()
        throw new ApiError('未登录或 token 已过期', 401)
      }
      if (!res.ok) {
        throw new ApiError(`API Error: ${res.status}`, res.status)
      }
      return (await res.blob()) as T
    }
    return this.handleResponse<T>(res)
  }

  async post<T>(path: string, body?: unknown): Promise<T> {
    const isFormData = body instanceof FormData
    const headers = this.getHeaders()
    if (isFormData) delete headers['Content-Type'] // let browser set multipart boundary
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers,
      body: isFormData ? body : body ? JSON.stringify(body) : undefined,
    })
    return this.handleResponse<T>(res)
  }

  async put<T>(path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: body ? JSON.stringify(body) : undefined,
    })
    return this.handleResponse<T>(res)
  }

  async delete<T>(path: string): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    })
    return this.handleResponse<T>(res)
  }
}

export const apiClient = new ApiClient(API_BASE)
