import { AlertCircle, CheckCircle2, Info } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useApp } from '../store/AppContext'

const MAIN_TABS = new Set(['/', '/checkin', '/papers', '/mine'])

export function ToastViewport() {
  const { toast } = useApp()
  const location = useLocation()
  if (!toast) return null
  const Icon = toast.tone === 'success' ? CheckCircle2 : toast.tone === 'error' ? AlertCircle : Info
  const withNav = MAIN_TABS.has(location.pathname)
  const isReader = location.pathname.startsWith('/reader')

  return (
    <div
      className={[
        'toast-viewport',
        withNav ? 'toast-viewport--with-nav' : '',
        isReader ? 'toast-viewport--reader' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      role="status"
      aria-live="polite"
    >
      <div className={`toast toast-${toast.tone}`} key={toast.id}>
        <Icon size={17} strokeWidth={2.2} aria-hidden="true" />
        <span>{toast.message}</span>
      </div>
    </div>
  )
}
