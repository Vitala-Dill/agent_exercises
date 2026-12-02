import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from '@/lib/toast'

interface RequirePermissionProps {
  code: string
  children: React.ReactNode
}

/** 路由级权限守卫：无权限时重定向工作台并提示。 */
export default function RequirePermission({ code, children }: RequirePermissionProps) {
  const { user, loading, hasPermission } = useAuth()
  const location = useLocation()
  const allowed = !loading && hasPermission(code)

  useEffect(() => {
    if (!loading && !allowed) {
      toast.error('无权限访问该页面', '当前身份不具备所需权限')
    }
  }, [loading, allowed, location.pathname])

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-live="polite">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <ShieldAlert className="h-4 w-4 animate-pulse" />
          正在校验访问权限...
        </div>
      </div>
    )
  }

  if (!allowed || !user) {
    return <Navigate to="/" replace state={{ denied: location.pathname }} />
  }

  return <>{children}</>
}
