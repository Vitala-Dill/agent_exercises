export type ToastVariant = 'success' | 'error' | 'info' | 'warning'

export interface ToastItem {
  id: number
  title: string
  description?: string
  variant: ToastVariant
}

type Listener = (items: ToastItem[]) => void

let items: ToastItem[] = []
let nextId = 1
const listeners = new Set<Listener>()

function emit() {
  listeners.forEach((listener) => listener(items))
}

export function subscribeToasts(listener: Listener): () => void {
  listeners.add(listener)
  listener(items)
  return () => listeners.delete(listener)
}

export function dismissToast(id: number): void {
  items = items.filter((item) => item.id !== id)
  emit()
}

export function pushToast(
  title: string,
  variant: ToastVariant = 'info',
  description?: string,
): number {
  const id = nextId++
  items = [...items, { id, title, description, variant }]
  emit()
  return id
}

export function clearToasts(): void {
  items = []
  emit()
}

export const toast = {
  show: pushToast,
  success: (title: string, description?: string) => pushToast(title, 'success', description),
  error: (title: string, description?: string) => pushToast(title, 'error', description),
  info: (title: string, description?: string) => pushToast(title, 'info', description),
  warning: (title: string, description?: string) => pushToast(title, 'warning', description),
}
