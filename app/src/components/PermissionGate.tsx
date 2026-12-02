import { useAuth } from '@/contexts/AuthContext'

interface PermissionGateProps {
  code: string
  children: React.ReactNode
  fallback?: React.ReactNode
}

/** 按权限点控制 UI 显隐。仅用于体验，安全边界始终由后端校验。 */
export default function PermissionGate({ code, children, fallback = null }: PermissionGateProps) {
  const { hasPermission } = useAuth()
  return <>{hasPermission(code) ? children : fallback}</>
}
