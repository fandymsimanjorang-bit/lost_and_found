import { useEffect, useRef, useState } from 'react'
import { Bell, CheckCheck, CheckCircle2, Info, ShieldAlert, TriangleAlert } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { timeAgo } from '../utils/helpers'

const TONE_ICON = {
  success: CheckCircle2,
  info: Info,
  warning: TriangleAlert,
  danger: ShieldAlert,
}

export default function NotificationBell({ scope = 'user' }) {
  const {
    notifications,
    unreadCount,
    markAllRead,
    markRead,
    adminNotifications,
    unreadAdminCount,
    markAllAdminRead,
    markAdminRead,
  } = useApp()
  const isAdminScope = scope === 'admin'
  const items = isAdminScope ? adminNotifications : notifications
  const unread = isAdminScope ? unreadAdminCount : unreadCount
  const markAll = isAdminScope ? markAllAdminRead : markAllRead
  const markOne = isAdminScope ? markAdminRead : markRead
  const label = isAdminScope ? 'Notifikasi admin' : 'Notifikasi pengguna'

  const [open, setOpen] = useState(false)
  const wrapperRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return undefined
    const handleClick = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    const handleKey = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const handleNotificationClick = (item) => {
    markOne(item.id)
    setOpen(false)
    if (item.link) navigate(item.link)
  }

  return (
    <div className="notif" ref={wrapperRef}>
      <button
        type="button"
        className={`icon-btn notif__trigger ${open ? 'is-active' : ''}`}
        onClick={() => setOpen((value) => !value)}
        aria-label={`${label}${unread ? `, ${unread} belum dibaca` : ''}`}
        aria-expanded={open}
      >
        <Bell size={20} />
        {unread > 0 && (
          <span className="notif__count is-unread">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="notif__panel" role="dialog" aria-label={`Daftar ${label.toLowerCase()}`}>
          <div className="notif__head">
            <div>
              <strong>{label}</strong>
              <span>{unread} belum dibaca</span>
            </div>
            <button type="button" className="text-btn" onClick={markAll} disabled={!unread}>
              <CheckCheck size={15} /> Tandai dibaca
            </button>
          </div>

          <div className="notif__list">
            {items.length === 0 && (
              <p className="notif__empty">
                {isAdminScope
                  ? 'Belum ada notifikasi admin.'
                  : 'Belum ada notifikasi untukmu.'}
              </p>
            )}
            {items.slice(0, 8).map((item) => {
              const Icon = TONE_ICON[item.tone] ?? Info
              return (
                <button
                  type="button"
                  key={item.id}
                  className={`notif__item ${item.read ? '' : 'is-unread'}`}
                  onClick={() => handleNotificationClick(item)}
                >
                  <span className={`notif__icon notif__icon--${item.tone}`}>
                    <Icon size={17} />
                  </span>
                  <span className="notif__body">
                    <strong>{item.title}</strong>
                    <span>{item.message}</span>
                    <small>{timeAgo(item.time)}</small>
                  </span>
                  {!item.read && <span className="notif__dot" aria-hidden="true" />}
                </button>
              )
            })}
          </div>

          <div className="notif__foot">
            {isAdminScope
              ? 'Terpisah dari notifikasi pengguna · hanya terlihat di panel admin.'
              : 'Notifikasi aktivitas pengguna di perangkat ini (data demo).'}
          </div>
        </div>
      )}
    </div>
  )
}
