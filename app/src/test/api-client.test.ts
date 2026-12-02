import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient, tokenStorage } from '@/services/api/client'
import { clearToasts, subscribeToasts, type ToastItem } from '@/lib/toast'

let toasts: ToastItem[] = []
let unsubscribe: (() => void) | null = null

function jsonResponse(body: unknown, status = 200, ok = status >= 200 && status < 300) {
  return {
    status,
    ok,
    json: async () => body,
  } as unknown as Response
}

describe('API 客户端业务码处理', () => {
  beforeEach(() => {
    localStorage.clear()
    clearToasts()
    toasts = []
    unsubscribe = subscribeToasts((items) => { toasts = items })
    window.history.replaceState({}, '', '/login')
  })

  afterEach(() => {
    unsubscribe?.()
    unsubscribe = null
  })

  it('成功响应只返回 data 字段', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ code: 200, message: 'success', data: { id: 1 } })))
    await expect(apiClient.get('/ping')).resolves.toEqual({ id: 1 })
  })

  it('业务码 403 统一提示无权限并抛出 ApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ code: 403, message: '无权限执行该操作', data: null })),
    )
    await expect(apiClient.post('/users', {})).rejects.toMatchObject({ code: 403 })
    expect(toasts.map((item) => item.title)).toContain('无权限执行该操作')
  })

  it('响应体业务码 401 清除 token', async () => {
    tokenStorage.set('token-123')
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ code: 401, message: '未登录或 token 已过期', data: null })),
    )
    await expect(apiClient.get('/users/me')).rejects.toMatchObject({ code: 401 })
    expect(tokenStorage.get()).toBeNull()
  })

  it('HTTP 401 清除 token', async () => {
    tokenStorage.set('token-123')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ detail: 'unauthorized' }, 401, false)))
    await expect(apiClient.get('/users/me')).rejects.toMatchObject({ code: 401 })
    expect(tokenStorage.get()).toBeNull()
  })

  it('HTTP 500 抛出错误且不误判业务码', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ message: 'server error' }, 500, false)))
    await expect(apiClient.get('/x')).rejects.toThrow('server error')
  })

  it('GET 查询参数被编码到 URL', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ code: 200, data: [] }))
    vi.stubGlobal('fetch', fetchMock)
    await apiClient.get('/users/search', { params: { page: 2, keyword: '张 三' } })
    const [url] = fetchMock.mock.calls[0] as [string]
    expect(url).toContain('page=2')
    expect(url).toContain('keyword=%E5%BC%A0+%E4%B8%89')
  })
})
