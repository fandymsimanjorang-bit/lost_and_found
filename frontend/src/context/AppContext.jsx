import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  DEMO_ADMIN,
  STATUS,
  initialAdminNotifications,
  initialNotifications,
  mockReports,
} from '../data/mockData'
import { nextReportId } from '../utils/helpers'
import { supabase } from '../lib/supabaseClient'

const AppContext = createContext(null)

const REPORTS_KEY = 'clf:reports:v1'
const NOTIFICATIONS_KEY = 'clf:notifications:v1'
const ADMIN_NOTIFICATIONS_KEY = 'clf:admin-notifications:v1'
const ADMIN_KEY = 'clf:admin:v1'
const USERS_KEY = 'clf:users:v1'
const USER_SESSION_KEY = 'clf:user-session:v1'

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

function toDbReport(report) {
  const dateOnly =
    typeof report.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(report.date)
      ? report.date.slice(0, 10)
      : new Date().toISOString().slice(0, 10)

  return {
    id: report.id,
    type: report.type,
    name: report.name,
    category: report.category,
    location: report.location,
    event_date: dateOnly,
    description: report.description,
    status: report.status ?? STATUS.PENDING,
    rejection_reason: report.rejectionReason ?? null,
    photo: report.photo ?? null,
    reporter: report.reporter ?? {},
    contact: report.contact ?? {},
    reported_at: report.reportedAt ?? new Date().toISOString(),
  }
}

function toDbClaim(reportId, claim) {
  return {
    id: claim.id,
    report_id: reportId,
    name: claim.name,
    nim: claim.nim ?? null,
    phone: claim.phone,
    proof: claim.proof ?? claim.note ?? '-',
    status: claim.status ?? 'DITINJAU',
    created_at: claim.createdAt ?? new Date().toISOString(),
  }
}

function toDbInquiry(reportId, info) {
  return {
    id: info.id,
    report_id: reportId,
    name: info.name,
    nim: info.nim ?? null,
    phone: info.phone,
    note: info.note ?? info.proof ?? '-',
    photo: info.photo ?? null,
    created_at: info.createdAt ?? new Date().toISOString(),
  }
}

function fromDbRow(row, claimsByReport, inquiriesByReport) {
  return {
    id: row.id,
    type: row.type,
    name: row.name,
    category: row.category,
    location: row.location,
    date: row.event_date,
    description: row.description,
    status: row.status,
    rejectionReason: row.rejection_reason ?? null,
    photo: row.photo ?? null,
    reporter: row.reporter ?? {},
    contact: row.contact ?? {},
    reportedAt: row.reported_at,
    claims: claimsByReport.get(row.id) ?? [],
    inquiries: inquiriesByReport.get(row.id) ?? [],
  }
}

// Hash sederhana khusus prototype agar password tidak tersimpan sebagai teks biasa.
// Pada backend nanti diganti bcrypt (lihat TASKS.md).
function hashPassword(password) {
  let hash = 5381
  const text = `clf:${password}`
  for (let i = 0; i < text.length; i += 1) {
    hash = ((hash << 5) + hash + text.charCodeAt(i)) >>> 0
  }
  return `h${hash.toString(16)}`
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
  const [users, setUsers] = useState(() => readStorage(USERS_KEY, []))
  const [currentUserEmail, setCurrentUserEmail] = useState(() => {
    try {
      return localStorage.getItem(USER_SESSION_KEY) || null
    } catch {
      return null
    }
  })
  const [toasts, setToasts] = useState([])

  useEffect(() => writeStorage(REPORTS_KEY, reports), [reports])
  useEffect(() => writeStorage(USERS_KEY, users), [users])
  useEffect(() => writeStorage(NOTIFICATIONS_KEY, notifications), [notifications])
  useEffect(
    () => writeStorage(ADMIN_NOTIFICATIONS_KEY, adminNotifications),
    [adminNotifications],
  )

  // Muat data awal dari Supabase jika tersedia dan tabel tidak kosong.
  useEffect(() => {
    if (!supabase) return
    let active = true

    async function loadFromSupabase() {
      try {
        const [reportsRes, claimsRes, inquiriesRes] = await Promise.all([
          supabase.from('reports').select('*').order('reported_at', { ascending: false }),
          supabase.from('claims').select('*').order('created_at', { ascending: true }),
          supabase.from('inquiries').select('*').order('created_at', { ascending: true }),
        ])

        if (!active) return

        if (reportsRes.error) {
          console.error('Gagal memuat tabel reports:', reportsRes.error)
          return
        }
        if (claimsRes.error) {
          console.error('Gagal memuat tabel claims:', claimsRes.error)
        }
        if (inquiriesRes.error) {
          console.error('Gagal memuat tabel inquiries:', inquiriesRes.error)
        }

        if (Array.isArray(reportsRes.data) && reportsRes.data.length > 0) {
          const claimsByReport = new Map()
          for (const c of claimsRes.data ?? []) {
            const list = claimsByReport.get(c.report_id) ?? []
            list.push({
              id: c.id,
              name: c.name,
              nim: c.nim ?? '',
              phone: c.phone,
              proof: c.proof,
              status: c.status,
              createdAt: c.created_at,
            })
            claimsByReport.set(c.report_id, list)
          }

          const inquiriesByReport = new Map()
          for (const i of inquiriesRes.data ?? []) {
            const list = inquiriesByReport.get(i.report_id) ?? []
            list.push({
              id: i.id,
              name: i.name,
              nim: i.nim ?? '',
              phone: i.phone,
              note: i.note,
              photo: i.photo ?? null,
              createdAt: i.created_at,
            })
            inquiriesByReport.set(i.report_id, list)
          }

          const merged = reportsRes.data.map((row) =>
            fromDbRow(row, claimsByReport, inquiriesByReport),
          )
          setReports(merged)
          writeStorage(REPORTS_KEY, merged)
        }
      } catch (err) {
        console.error('Error koneksi awal ke Supabase:', err)
      }
    }

    loadFromSupabase()
    return () => {
      active = false
    }
  }, [])

  // Sinkronisasi antar-tab: laporan yang dikirim di tab lain langsung muncul di dashboard admin.
  useEffect(() => {
    const syncFromStorage = (event) => {
      if (!event.newValue) return
      try {
        if (event.key === ADMIN_KEY) {
          setIsAdmin(event.newValue === '1')
          return
        }
        if (event.key === USER_SESSION_KEY) {
          setCurrentUserEmail(event.newValue || null)
          return
        }
        const parsed = JSON.parse(event.newValue)
        if (!Array.isArray(parsed)) return
        if (event.key === REPORTS_KEY) setReports(parsed)
        if (event.key === USERS_KEY) setUsers(parsed)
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

  const login = useCallback((email, password) => {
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
  }, [])

  const logout = useCallback(() => {
    setIsAdmin(false)
    try {
      localStorage.removeItem(ADMIN_KEY)
    } catch {
      /* noop */
    }
  }, [])

  const currentUser = useMemo(() => {
    if (!currentUserEmail) return null
    const found = users.find((user) => user.email === currentUserEmail)
    if (!found) return null
    const { passwordHash, ...safeUser } = found
    return safeUser
  }, [users, currentUserEmail])

  const startUserSession = useCallback((email) => {
    setCurrentUserEmail(email)
    try {
      localStorage.setItem(USER_SESSION_KEY, email)
    } catch {
      /* noop */
    }
  }, [])

  const registerUser = useCallback(
    ({ name, nim, email, phone, password }) => {
      const normalizedEmail = email.trim().toLowerCase()
      if (users.some((user) => user.email === normalizedEmail)) {
        return { ok: false, error: 'Email ini sudah terdaftar. Silakan masuk.' }
      }
      const user = {
        name: name.trim(),
        nim: nim.trim(),
        email: normalizedEmail,
        phone: phone.trim(),
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      }
      setUsers((current) => [...current, user])
      startUserSession(normalizedEmail)
      pushToast(`Selamat datang, ${user.name}. Akunmu berhasil dibuat.`, 'success')
      return { ok: true, user }
    },
    [users, startUserSession, pushToast],
  )

  const loginUser = useCallback(
    (email, password) => {
      const normalizedEmail = email.trim().toLowerCase()
      const found = users.find((user) => user.email === normalizedEmail)
      if (!found) {
        return { ok: false, error: 'Email belum terdaftar. Silakan daftar dulu.' }
      }
      if (found.passwordHash !== hashPassword(password)) {
        return { ok: false, error: 'Password salah. Coba lagi ya.' }
      }
      startUserSession(normalizedEmail)
      pushToast(`Selamat datang kembali, ${found.name}.`, 'success')
      return { ok: true, user: found }
    },
    [users, startUserSession, pushToast],
  )

  const logoutUser = useCallback(() => {
    setCurrentUserEmail(null)
    try {
      localStorage.removeItem(USER_SESSION_KEY)
    } catch {
      /* noop */
    }
    pushToast('Kamu sudah keluar dari akun pengguna.', 'success')
  }, [pushToast])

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
        inquiries: [],
      }
      const nextReports = [report, ...reports]
      setReports(nextReports)
      writeStorage(REPORTS_KEY, nextReports)

      if (supabase) {
        supabase
          .from('reports')
          .upsert(toDbReport(report))
          .select()
          .then(({ error }) => {
            if (error) console.error('Gagal menyimpan laporan ke Supabase:', error)
          })
      }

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
      const nextReports = reports.map((report) => (report.id === id ? updated : report))
      setReports(nextReports)
      writeStorage(REPORTS_KEY, nextReports)

      if (supabase) {
        supabase
          .from('reports')
          .update({
            status: updated.status,
            rejection_reason: updated.rejectionReason ?? null,
          })
          .eq('id', id)
          .select()
          .then(({ error }) => {
            if (error) console.error('Gagal memperbarui status laporan di Supabase:', error)
          })
      }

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
      const nextReports = reports.filter((report) => report.id !== id)
      setReports(nextReports)
      writeStorage(REPORTS_KEY, nextReports)

      if (supabase) {
        supabase
          .from('reports')
          .delete()
          .eq('id', id)
          .select()
          .then(({ error }) => {
            if (error) console.error('Gagal menghapus laporan di Supabase:', error)
          })
      }

      pushToast('Laporan berhasil dihapus.', 'warning')
    },
    [reports, pushToast],
  )

  const submitClaim = useCallback(
    (id, claim) => {
      const target = reports.find((report) => report.id === id)
      if (!target) return null
      const newClaim = {
        ...claim,
        id: `CLM-${Date.now().toString().slice(-4)}`,
        status: 'MENUNGGU_VERIFIKASI',
        createdAt: new Date().toISOString(),
      }
      const nextStatus = target.status === STATUS.VERIFIED ? STATUS.CLAIMING : target.status
      const updated = {
        ...target,
        status: nextStatus,
        claims: [...(target.claims ?? []), newClaim],
      }
      const nextReports = reports.map((report) => (report.id === id ? updated : report))
      setReports(nextReports)
      writeStorage(REPORTS_KEY, nextReports)

      if (supabase) {
        supabase
          .from('claims')
          .insert(toDbClaim(id, newClaim))
          .select()
          .then(({ error }) => {
            if (error) console.error('Gagal menyimpan klaim ke Supabase:', error)
          })

        if (nextStatus !== target.status) {
          supabase
            .from('reports')
            .update({ status: nextStatus })
            .eq('id', id)
            .select()
            .then(({ error }) => {
              if (error) console.error('Gagal memperbarui status klaim laporan:', error)
            })
        }
      }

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
      const newInquiry = {
        ...info,
        id: `FIN-${Date.now().toString().slice(-4)}`,
        createdAt: new Date().toISOString(),
      }
      const updated = {
        ...target,
        inquiries: [...(target.inquiries ?? []), newInquiry],
      }
      const nextReports = reports.map((report) => (report.id === id ? updated : report))
      setReports(nextReports)
      writeStorage(REPORTS_KEY, nextReports)

      if (supabase) {
        supabase
          .from('inquiries')
          .insert(toDbInquiry(id, newInquiry))
          .select()
          .then(({ error }) => {
            if (error) console.error('Gagal menyimpan info penemuan ke Supabase:', error)
          })
      }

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
      currentUser,
      toasts,
      login,
      logout,
      registerUser,
      loginUser,
      logoutUser,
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
      currentUser,
      toasts,
      login,
      logout,
      registerUser,
      loginUser,
      logoutUser,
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