import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authService, type CurrentUser } from '@/services/auth'
import { ROLE_LABELS, hasPermission, type RoleCode } from '@/lib/rbac'

interface AuthContextValue {
  user: CurrentUser | null
  loading: boolean
  role: RoleCode | null
  roleLabel: string
  isAdmin: boolean
  hasPermission: (code: string) => boolean
  refresh: () => Promise<CurrentUser | null>
  signOut: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async (): Promise<CurrentUser | null> => {
    if (!authService.isLoggedIn()) {
      setUser(null)
      setLoading(false)
      return null
    }
    setLoading(true)
    try {
      const me = await authService.getMe()
      setUser(me)
      return me
    } catch {
      // 登录态失效：清除本地凭证，由守卫跳转登录页
      authService.logout()
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const signOut = useCallback(() => {
    authService.logout()
    setUser(null)
  }, [])

  const can = useCallback((code: string) => hasPermission(user, code), [user])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      role: user?.role ?? null,
      roleLabel: user?.role ? ROLE_LABELS[user.role] : '未分配身份',
      isAdmin: Boolean(user?.is_superuser || user?.role === 'admin'),
      hasPermission: can,
      refresh,
      signOut,
    }),
    [user, loading, can, refresh, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth 必须在 AuthProvider 内使用')
  return context
}
