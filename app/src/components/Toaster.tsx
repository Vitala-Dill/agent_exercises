import { useEffect, useState } from 'react'
import { CheckCircle2, Info, TriangleAlert, X, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { dismissToast, subscribeToasts, type ToastItem } from '@/lib/toast'

const VARIANT_STYLE: Record<ToastItem['variant'], { icon: typeof Info; className: string }> = {
  success: { icon: CheckCircle2, className: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
  error: { icon: XCircle, className: 'border-red-200 bg-red-50 text-red-800' },
  warning: { icon: TriangleAlert, className: 'border-amber-200 bg-amber-50 text-amber-800' },
  info: { icon: Info, className: 'border-slate-200 bg-white text-slate-800' },
}

export default function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([])

  useEffect(() => subscribeToasts(setItems), [])

  useEffect(() => {
    if (items.length === 0) return
    const timers = items.map((item) =>
      window.setTimeout(() => dismissToast(item.id), 3200),
    )
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [items])

  if (items.length === 0) return null

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed right-4 top-4 z-[100] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2"
    >
      {items.map((item) => {
        const style = VARIANT_STYLE[item.variant]
        const Icon = style.icon
        return (
          <div
            key={item.id}
            role="status"
            className={cn(
              'animate-in fade-in slide-in-from-top-2 duration-200 flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg shadow-slate-900/5',
              style.className,
            )}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium leading-5">{item.title}</p>
              {item.description && (
                <p className="mt-0.5 text-xs leading-5 opacity-80">{item.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              aria-label="关闭提示"
              className="rounded p-0.5 opacity-60 transition-opacity hover:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
