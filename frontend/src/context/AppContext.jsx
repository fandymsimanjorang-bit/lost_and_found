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
import {
  clearSessionCache,
  deleteReportRemote,
  ensureSession,
  fetchAdminReports,
  fetchMyReports,
  fetchNotifications,
  fetchProfile,
  fetchPublicReports,
  isSupabaseEnabled,
  markAllNotificationsReadRemote,
  markNotificationReadRemote,
  resetDemoRemote,
  setReportStatusRemote,
  signInAdmin,
  signOutAdmin,
  submitClaimRemote,
  submitInquiryRemote,
  submitReportRemote,
} from '../lib/api'

const AppContext = createContext(null)

const REPORTS_KEY = 'clf:reports:v1'
const NOTIFICATIONS_KEY = 'clf:notifications:v1'
const ADMIN_NOTIFICATIONS_KEY = 'clf:admin-notifications:v1'
const ADMIN_KEY = 'clf:admin:v1'
const USERS_KEY = 'clf:users:v1'
const USER_SESSION_KEY = 'clf:user-session:v1'
const MY_REPORTS_KEY = 'clf:my-reports:v1'

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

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

// Hash sederhana khusus prototype agar password tidak tersimpan sebagai teks biasa.
// Akun pengguna masih lokal; admin memakai Supabase Auth saat env terisi.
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
    if (isSupabaseEnabled) return false
    try {
      return localStorage.getItem(ADMIN_KEY) === '1'
    } catch {
      return false
    }
  })
  const [authReady, setAuthReady] = useState(!isSupabaseEnabled)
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

  // ---------------------------------------------------------------------
  // Sinkronisasi Supabase: sesi, laporan, dan notifikasi.
  // ---------------------------------------------------------------------
  const syncFromSupabase = useCallback(async () => {
    if (!isSupabaseEnabled) return

    try {
      await ensureSession()
      const {
        data: { session },
      } = await supabase.auth.getSession()

      const user = session?.user ?? null
      const profile =
        user && !user.is_anonymous ? await fetchProfile(user.id) : null
      const admin = profile?.role === 'ADMIN'

      setIsAdmin(admin)
      setAuthReady(true)

      let list = []
      try {
        list = admin ? await fetchAdminReports() : await fetchPublicReports()
      } catch (error) {
        console.error('Gagal memuat laporan dari Supabase:', error)
      }

      if (!admin) {
        // Gabungkan laporan milik sesi ini (termasuk yang masih pending atau
        // ditolak) agar pengirim tetap bisa memantau statusnya.
        let mine = []
        if (user?.id) {
          try {
            mine = await fetchMyReports()
          } catch (error) {
            console.error('Gagal memuat laporan pribadi dari Supabase:', error)
          }
        }

        const byId = new Map(list.map((item) => [item.id, item]))
        mine.forEach((item) => byId.set(item.id, item))

        // Sisa laporan yang baru dikirim dari browser ini tetapi belum
        // tersimpan di server (mis. koneksi terputus) tetap ditampilkan.
        const localMine = readStorage(MY_REPORTS_KEY, [])
        const stillLocal = localMine.filter((item) => !byId.has(item.id))
        if (stillLocal.length !== localMine.length) {
          writeStorage(MY_REPORTS_KEY, stillLocal)
        }

        list = [...stillLocal, ...byId.values()].sort(
          (a, b) => new Date(b.reportedAt ?? 0) - new Date(a.reportedAt ?? 0),
        )
      }

      setReports(list)
      writeStorage(REPORTS_KEY, list)

      try {
        const items = await fetchNotifications({ admin, userId: user?.id })
        if (admin) {
          setAdminNotifications(items)
          setNotifications([])
        } else {
          setNotifications(items)
        }
      } catch (error) {
        console.error('Gagal memuat notifikasi dari Supabase:', error)
      }
    } catch (error) {
      console.error('Sinkronisasi Supabase gagal:', error)
      setAuthReady(true)
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseEnabled) return undefined

    let disposed = false
    let timer = null

    const run = () => {
      if (!disposed) syncFromSupabase()
    }
    const schedule = () => {
      if (timer) clearTimeout(timer)
      timer = setTimeout(run, 600)
    }

    run()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session?.user?.is_anonymous) return
      if (event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') return
      clearSessionCache()
      schedule()
    })

    const channel = supabase
      .channel('clf-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, schedule)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'claims' }, schedule)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inquiries' }, schedule)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, schedule)
      .subscribe()

    const interval = setInterval(run, 60000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') run()
    }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      disposed = true
      if (timer) clearTimeout(timer)
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
      subscription.unsubscribe()
      supabase.removeChannel(channel)
    }
  }, [syncFromSupabase])

  // Sinkronisasi antar-tab untuk mode demo lokal.
  useEffect(() => {
    const syncFromStorage = (event) => {
      if (!event.newValue) return
      try {
        if (event.key === USER_SESSION_KEY) {
          setCurrentUserEmail(event.newValue || null)
          return
        }
        if (isSupabaseEnabled) return
        if (event.key === ADMIN_KEY) {
          setIsAdmin(event.newValue === '1')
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

  const login = useCallback(
    async (email, password) => {
      if (isSupabaseEnabled) {
        const result = await signInAdmin(email, password)
        if (!result.ok) return result
        await syncFromSupabase()
        return { ok: true }
      }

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
        ? { ok: true }
        : { ok: false, error: 'Email atau password admin salah. Gunakan kredensial demo di bawah.' }
    },
    [syncFromSupabase],
  )

  const logout = useCallback(async () => {
    setIsAdmin(false)
    if (isSupabaseEnabled) {
      await signOutAdmin()
      await syncFromSupabase()
      return
    }
    try {
      localStorage.removeItem(ADMIN_KEY)
    } catch {
      /* noop */
    }
  }, [syncFromSupabase])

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
    async (payload) => {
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
      writeStorage(MY_REPORTS_KEY, [report, ...readStorage(MY_REPORTS_KEY, [])])

      let finalReport = report

      if (isSupabaseEnabled) {
        try {
          const saved = await submitReportRemote(report)
          // Server bisa mengganti ID bila bentrok dengan laporan pending lain
          // yang tidak tampil di view publik. Pakai ID final dari server.
          if (saved?.id && saved.id !== report.id) {
            finalReport = {
              ...report,
              id: saved.id,
              reportedAt: saved.reported_at ?? report.reportedAt,
            }
            const replaceLocal = (list) =>
              list.map((item) => (item.id === report.id ? finalReport : item))
            setReports((current) => {
              const updated = replaceLocal(current)
              writeStorage(REPORTS_KEY, updated)
              return updated
            })
            writeStorage(MY_REPORTS_KEY, replaceLocal(readStorage(MY_REPORTS_KEY, [])))
          }
          await syncFromSupabase()
        } catch (error) {
          console.error('Gagal menyimpan laporan ke Supabase:', error)
          pushToast('Laporan tersimpan lokal, tetapi gagal sinkron ke server.', 'warning')
        }
      }

      pushNotification({
        ...statusNotification(STATUS.PENDING, finalReport),
        link: `/barang/${finalReport.id}`,
      })
      pushAdminNotification({
        title: 'Laporan baru menunggu verifikasi',
        message: `${finalReport.name} · ${finalReport.reporter?.name ?? 'Pengguna'} baru saja dikirim.`,
        tone: 'warning',
      })
      pushToast('Laporan berhasil dikirim. Menunggu verifikasi admin.', 'success')
      return finalReport
    },
    [
      reports,
      pushNotification,
      pushAdminNotification,
      pushToast,
      syncFromSupabase,
    ],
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

      if (isSupabaseEnabled) {
        setReportStatusRemote(id, status, options.reason)
          .then(() => syncFromSupabase())
          .catch((error) => {
            console.error('Gagal memperbarui status laporan:', error)
            pushToast(error.message || 'Gagal memperbarui status di server.', 'warning')
            syncFromSupabase()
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
    [reports, pushNotification, pushToast, syncFromSupabase],
  )

  const deleteReport = useCallback(
    (id) => {
      const nextReports = reports.filter((report) => report.id !== id)
      setReports(nextReports)
      writeStorage(REPORTS_KEY, nextReports)

      if (isSupabaseEnabled) {
        deleteReportRemote(id)
          .then(() => syncFromSupabase())
          .catch((error) => {
            console.error('Gagal menghapus laporan:', error)
            pushToast(error.message || 'Gagal menghapus laporan di server.', 'warning')
            syncFromSupabase()
          })
      }

      pushToast('Laporan berhasil dihapus.', 'warning')
    },
    [reports, pushToast, syncFromSupabase],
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

      if (isSupabaseEnabled) {
        submitClaimRemote(id, claim)
          .then(() => syncFromSupabase())
          .catch((error) => {
            console.error('Gagal menyimpan klaim:', error)
            pushToast(error.message || 'Gagal mengirim klaim ke server.', 'warning')
            syncFromSupabase()
          })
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
    [reports, pushNotification, pushAdminNotification, pushToast, syncFromSupabase],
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

      if (isSupabaseEnabled) {
        submitInquiryRemote(id, info)
          .then(() => syncFromSupabase())
          .catch((error) => {
            console.error('Gagal menyimpan info penemuan:', error)
            pushToast(error.message || 'Gagal mengirim info penemuan ke server.', 'warning')
            syncFromSupabase()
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
    [reports, pushNotification, pushAdminNotification, pushToast, syncFromSupabase],
  )

  const markAllRead = useCallback(() => {
    setNotifications((current) => current.map((item) => ({ ...item, read: true })))
    if (isSupabaseEnabled) {
      markAllNotificationsReadRemote('USER').catch((error) =>
        console.error('Gagal menandai notifikasi dibaca:', error),
      )
    }
  }, [])

  const markRead = useCallback((id) => {
    setNotifications((current) =>
      current.map((item) => (item.id === id ? { ...item, read: true } : item)),
    )
    if (isSupabaseEnabled && UUID_PATTERN.test(String(id))) {
      markNotificationReadRemote(id).catch((error) =>
        console.error('Gagal menandai notifikasi dibaca:', error),
      )
    }
  }, [])

  const markAllAdminRead = useCallback(() => {
    setAdminNotifications((current) => current.map((item) => ({ ...item, read: true })))
    if (isSupabaseEnabled) {
      markAllNotificationsReadRemote('ADMIN').catch((error) =>
        console.error('Gagal menandai notifikasi admin dibaca:', error),
      )
    }
  }, [])

  const markAdminRead = useCallback((id) => {
    setAdminNotifications((current) =>
      current.map((item) => (item.id === id ? { ...item, read: true } : item)),
    )
    if (isSupabaseEnabled && UUID_PATTERN.test(String(id))) {
      markNotificationReadRemote(id).catch((error) =>
        console.error('Gagal menandai notifikasi admin dibaca:', error),
      )
    }
  }, [])

  const resetDemo = useCallback(() => {
    setReports(mockReports)
    setNotifications(initialNotifications)
    setAdminNotifications(initialAdminNotifications)
    writeStorage(MY_REPORTS_KEY, [])

    if (isSupabaseEnabled) {
      resetDemoRemote(mockReports)
        .then(() => syncFromSupabase())
        .catch((error) => {
          console.error('Gagal reset data demo di Supabase:', error)
          pushToast('Reset lokal berhasil, tetapi gagal sinkron ke server.', 'warning')
        })
    }

    pushToast('Data demo berhasil dikembalikan ke kondisi awal.', 'success')
  }, [pushToast, syncFromSupabase])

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
      authReady,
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
      authReady,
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
