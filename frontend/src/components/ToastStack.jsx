import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { useApp } from '../context/AppContext'

const ICONS = {
  success: CheckCircle2,
  warning: AlertTriangle,
  info: Info,
  danger: XCircle,
}

export default function ToastStack() {
  const { toasts, removeToast } = useApp()

  if (!toasts.length) return null

  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.tone] ?? Info
        return (
          <div key={toast.id} className={`toast toast--${toast.tone}`} role="status">
            <span className="toast__icon">
              <Icon size={19} />
            </span>
            <p>{toast.message}</p>
            <button type="button" onClick={() => removeToast(toast.id)} aria-label="Tutup notifikasi">
              <X size={16} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
