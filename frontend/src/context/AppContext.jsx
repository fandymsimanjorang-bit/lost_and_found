import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  DEMO_ADMIN,
  STATUS,
  initialAdminNotifications,
  initialNotifications,
  mockReports,
} from '../data/mockData'
import { nextReportId } from '../utils/helpers'

const AppContext = createContext(null)

const REPORTS_KEY = 'clf:reports:v1'
const NOTIFICATIONS_KEY = 'clf:notifications:v1'
const ADMIN_NOTIFICATIONS_KEY = 'clf:admin-notifications:v1'
const ADMIN_KEY = 'clf:admin:v1'

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : fallback
  } catch {
    return fallback
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Abaikan bila kuota localStorage penuh (mis. foto demo berukuran besar).
  }
}

function statusNotification(status, report) {
  switch (status) {
    case STATUS.VERIFIED:
      return {
        title: 'Laporan diverifikasi',
        message: `Laporan "${report.name}" sudah tayang dan dapat dilihat publik.`,
        tone: 'success',
      }
    case STATUS.CLAIMING:
      return {
        title: 'Klaim sedang diproses',
        message: `Klaim untuk "${report.name}" sedang ditinjau admin.`,
        tone: 'info',
      }
    case STATUS.RETURNED:
      return {
        title: 'Barang telah dikembalikan',
        message: `Laporan "${report.name}" ditandai selesai. Terima kasih!`,
        tone: 'success',
      }
    case STATUS.REJECTED:
      return {
        title: 'Laporan ditolak',
        message: `Laporan "${report.name}" belum dapat dipublikasikan.`,
        tone: 'danger',
      }
    default:
      return {
        title: 'Laporan menunggu verifikasi',
        message: `Laporan "${report.name}" akan ditinjau admin dalam 1×24 jam.`,
        tone: 'warning',
      }
  }
}

export function AppProvider({ children }) {
  const [reports, setReports] = useState(() => readStorage(REPORTS_KEY, mockReports))
  const [notifications, setNotifications] = useState(() =>
    readStorage(NOTIFICATIONS_KEY, initialNotifications),
  )
  const [adminNotifications, setAdminNotifications] = useState(() =>
    readStorage(ADMIN_NOTIFICATIONS_KEY, initialAdminNotifications),
  )
  const [isAdmin, setIsAdmin] = useState(() => {
    try {
      return localStorage.getItem(ADMIN_KEY) === '1'
    } catch {
      return false
    }
  })
  const [toasts, setToasts] = useState([])

  useEffect(() => writeStorage(REPORTS_KEY, reports), [reports])
  useEffect(() => writeStorage(NOTIFICATIONS_KEY, notifications), [notifications])
  useEffect(
    () => writeStorage(ADMIN_NOTIFICATIONS_KEY, adminNotifications),
    [adminNotifications],
  )

  // Sinkronisasi antar-tab: laporan yang dikirim di tab lain langsung muncul di dashboard admin.
  useEffect(() => {
    const syncFromStorage = (event) => {
      if (!event.newValue) return
      try {
        if (event.key === ADMIN_KEY) {
          setIsAdmin(event.newValue === '1')
          return
        }
        const parsed = JSON.parse(event.newValue)
        if (!Array.isArray(parsed)) return
        if (event.key === REPORTS_KEY) setReports(parsed)
        if (event.key === NOTIFICATIONS_KEY) setNotifications(parsed)
        if (event.key === ADMIN_NOTIFICATIONS_KEY) setAdminNotifications(parsed)
      } catch {
        // Abaikan data storage yang tidak valid.
      }
    }
    window.addEventListener('storage', syncFromStorage)
    return () => window.removeEventListener('storage', syncFromStorage)
  }, [])

  const removeToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const pushToast = useCallback(
    (message, tone = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`
      setToasts((current) => [...current.slice(-2), { id, message, tone }])
      window.setTimeout(() => removeToast(id), 4200)
    },
    [removeToast],
  )

  const pushNotification = useCallback(({ title, message, tone = 'info', link = null }) => {
    const notification = {
      id: `NTF-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      title,
      message,
      tone,
      link,
      time: new Date().toISOString(),
      read: false,
    }
    setNotifications((current) => [notification, ...current].slice(0, 30))
  }, [])

  const pushAdminNotification = useCallback(
    ({ title, message, tone = 'info', link = '/admin' }) => {
      const notification = {
        id: `ADM-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        title,
        message,
        tone,
        link,
        time: new Date().toISOString(),
        read: false,
      }
      setAdminNotifications((current) => [notification, ...current].slice(0, 30))
    },
    [],
  )

  const login = useCallback(
    (email, password) => {
      const valid =
        email.trim().toLowerCase() === DEMO_ADMIN.email &&
        password === DEMO_ADMIN.password
      if (valid) {
        setIsAdmin(true)
        try {
          localStorage.setItem(ADMIN_KEY, '1')
        } catch {
          /* noop */
        }
      }
      return valid
    },
    [],
  )

  const logout = useCallback(() => {
    setIsAdmin(false)
    try {
      localStorage.removeItem(ADMIN_KEY)
    } catch {
      /* noop */
    }
  }, [])

  const addReport = useCallback(
    (payload) => {
      const report = {
        ...payload,
        id: nextReportId(reports),
        status: STATUS.PENDING,
        reportedAt: new Date().toISOString(),
        verifiedAt: null,
        returnedAt: null,
        rejectionReason: null,
        claims: [],
      }
      setReports((current) => [report, ...current])
      pushNotification({
        ...statusNotification(STATUS.PENDING, report),
        link: `/barang/${report.id}`,
      })
      pushAdminNotification({
        title: 'Laporan baru menunggu verifikasi',
        message: `${report.name} · ${report.reporter?.name ?? 'Pengguna'} baru saja dikirim.`,
        tone: 'warning',
      })
      pushToast('Laporan berhasil dikirim. Menunggu verifikasi admin.', 'success')
      return report
    },
    [reports, pushNotification, pushAdminNotification, pushToast],
  )

  const updateStatus = useCallback(
    (id, status, options = {}) => {
      const target = reports.find((report) => report.id === id)
      if (!target) return null
      const updated = {
        ...target,
        status,
        rejectionReason:
          status === STATUS.REJECTED
            ? options.reason || target.rejectionReason
            : target.rejectionReason,
        verifiedAt:
          status === STATUS.VERIFIED ? new Date().toISOString() : target.verifiedAt,
        returnedAt:
          status === STATUS.RETURNED ? new Date().toISOString() : target.returnedAt,
        claims:
          status === STATUS.RETURNED && target.claims?.length
            ? target.claims.map((claim) => ({ ...claim, status: 'DISETUJUI' }))
            : target.claims,
      }
      setReports((current) =>
        current.map((report) => (report.id === id ? updated : report)),
      )
      pushNotification({
        ...statusNotification(status, updated),
        link: `/barang/${updated.id}`,
      })
      const messages = {
        [STATUS.VERIFIED]: 'Laporan berhasil diverifikasi dan dipublikasikan.',
        [STATUS.CLAIMING]: 'Status diubah ke Dalam Proses Klaim.',
        [STATUS.RETURNED]: 'Laporan ditandai sebagai Barang Dikembalikan.',
        [STATUS.REJECTED]: 'Laporan ditolak.',
      }
      pushToast(
        messages[status] ?? 'Status laporan diperbarui.',
        status === STATUS.REJECTED ? 'warning' : 'success',
      )
      return updated
    },
    [reports, pushNotification, pushToast],
  )

  const deleteReport = useCallback(
    (id) => {
      setReports((current) => current.filter((report) => report.id !== id))
      pushToast('Laporan berhasil dihapus.', 'warning')
    },
    [pushToast],
  )

  const submitClaim = useCallback(
    (id, claim) => {
      const target = reports.find((report) => report.id === id)
      if (!target) return null
      const updated = {
        ...target,
        status: target.status === STATUS.VERIFIED ? STATUS.CLAIMING : target.status,
        claims: [
          ...(target.claims ?? []),
          {
            ...claim,
            id: `CLM-${Date.now().toString().slice(-4)}`,
            status: 'MENUNGGU_VERIFIKASI',
            createdAt: new Date().toISOString(),
          },
        ],
      }
      setReports((current) =>
        current.map((report) => (report.id === id ? updated : report)),
      )
      pushNotification({
        title: 'Klaim berhasil diajukan',
        message: `Klaim untuk "${updated.name}" sedang diperiksa admin.`,
        tone: 'info',
        link: `/barang/${updated.id}`,
      })
      pushAdminNotification({
        title: 'Klaim baru diajukan',
        message: `${claim.name} mengajukan klaim untuk "${updated.name}".`,
        tone: 'info',
      })
      pushToast('Klaim berhasil diajukan. Admin akan menghubungi kamu.', 'success')
      return updated
    },
    [reports, pushNotification, pushAdminNotification, pushToast],
  )

  const submitFinderInfo = useCallback(
    (id, info) => {
      const target = reports.find((report) => report.id === id)
      if (!target) return null
      const updated = {
        ...target,
        inquiries: [
          ...(target.inquiries ?? []),
          {
            ...info,
            id: `FIN-${Date.now().toString().slice(-4)}`,
            createdAt: new Date().toISOString(),
          },
        ],
      }
      setReports((current) =>
        current.map((report) => (report.id === id ? updated : report)),
      )
      pushNotification({
        title: 'Info penemuan terkirim',
        message: `Admin akan menghubungkanmu dengan pelapor "${updated.name}".`,
        tone: 'info',
        link: `/barang/${updated.id}`,
      })
      pushAdminNotification({
        title: 'Info penemuan baru',
        message: `${info.name} melaporkan menemukan "${updated.name}".`,
        tone: 'info',
      })
      pushToast('Info penemuan terkirim. Admin akan menghubungkanmu dengan pemilik.', 'success')
      return updated
    },
    [reports, pushNotification, pushAdminNotification, pushToast],
  )

  const markAllRead = useCallback(() => {
    setNotifications((current) => current.map((item) => ({ ...item, read: true })))
  }, [])

  const markRead = useCallback((id) => {
    setNotifications((current) =>
      current.map((item) => (item.id === id ? { ...item, read: true } : item)),
    )
  }, [])

  const markAllAdminRead = useCallback(() => {
    setAdminNotifications((current) => current.map((item) => ({ ...item, read: true })))
  }, [])

  const markAdminRead = useCallback((id) => {
    setAdminNotifications((current) =>
      current.map((item) => (item.id === id ? { ...item, read: true } : item)),
    )
  }, [])

  const resetDemo = useCallback(() => {
    setReports(mockReports)
    setNotifications(initialNotifications)
    setAdminNotifications(initialAdminNotifications)
    pushToast('Data demo berhasil dikembalikan ke kondisi awal.', 'success')
  }, [pushToast])

  const unreadCount = notifications.filter((item) => !item.read).length
  const unreadAdminCount = adminNotifications.filter((item) => !item.read).length

  const value = useMemo(
    () => ({
      reports,
      notifications,
      unreadCount,
      adminNotifications,
      unreadAdminCount,
      isAdmin,
      toasts,
      login,
      logout,
      addReport,
      updateStatus,
      deleteReport,
      submitClaim,
      submitFinderInfo,
      markAllRead,
      markRead,
      markAllAdminRead,
      markAdminRead,
      resetDemo,
      pushToast,
      removeToast,
    }),
    [
      reports,
      notifications,
      unreadCount,
      adminNotifications,
      unreadAdminCount,
      isAdmin,
      toasts,
      login,
      logout,
      addReport,
      updateStatus,
      deleteReport,
      submitClaim,
      submitFinderInfo,
      markAllRead,
      markRead,
      markAllAdminRead,
      markAdminRead,
      resetDemo,
      pushToast,
      removeToast,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp harus dipakai di dalam AppProvider')
  return context
}
