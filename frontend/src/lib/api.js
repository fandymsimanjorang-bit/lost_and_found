import { supabase } from './supabaseClient'

export const isSupabaseEnabled = Boolean(supabase)

const REPORT_BUCKET = 'report-photos'
const INQUIRY_BUCKET = 'inquiry-photos'
const SIGNED_URL_TTL = 60 * 60

let sessionPromise = null

export function clearSessionCache() {
  sessionPromise = null
}

/**
 * Pastikan ada sesi Supabase. Pengunjung publik memakai anonymous auth agar
 * notifikasi dan kepemilikan laporan bisa disimpan di server.
 */
export async function ensureSession() {
  if (!supabase) return null
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (session) return session

      const { data, error } = await supabase.auth.signInAnonymously()
      if (error) {
        console.warn('Anonymous sign-in tidak tersedia:', error.message)
        sessionPromise = null
        return null
      }
      return data.session
    })().catch((error) => {
      console.warn('Gagal membuat sesi Supabase:', error)
      sessionPromise = null
      return null
    })
  }
  return sessionPromise
}

export async function getCurrentSession() {
  if (!supabase) return null
  const { data: { session } } = await supabase.auth.getSession()
  return session
}

export async function fetchProfile(userId) {
  if (!supabase || !userId) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, nim, phone, faculty, role')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    console.error('Gagal memuat profil:', error)
    return null
  }
  return data
}

export async function signInAdmin(email, password) {
  if (!supabase) {
    return { ok: false, error: 'Supabase belum dikonfigurasi.' }
  }

  clearSessionCache()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    const message = /invalid login credentials/i.test(error.message)
      ? 'Email atau password admin salah.'
      : /email not confirmed/i.test(error.message)
        ? 'Email admin belum dikonfirmasi. Cek kotak masuk atau konfirmasi lewat dashboard Supabase.'
        : error.message
    return { ok: false, error: message }
  }

  if (!data.session || !data.user) {
    return {
      ok: false,
      error:
        'Login berhasil tetapi sesi belum aktif. Konfirmasi email admin terlebih dahulu di dashboard Supabase.',
    }
  }

  const profile = await fetchProfile(data.user.id)
  if (!profile || profile.role !== 'ADMIN') {
    await supabase.auth.signOut()
    clearSessionCache()
    return {
      ok: false,
      error: 'Akun ini bukan admin. Minta pengelola memberi role ADMIN di tabel profiles.',
    }
  }

  return { ok: true, profile }
}

export async function signOutAdmin() {
  if (!supabase) return
  await supabase.auth.signOut()
  clearSessionCache()
}

function dataUrlToBlob(dataUrl) {
  const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(dataUrl)
  if (!match) throw new Error('Format foto tidak dikenali.')

  const mime = match[1] || 'image/jpeg'
  const raw = match[2] ? atob(match[3]) : decodeURIComponent(match[3])
  const bytes = new Uint8Array(raw.length)
  for (let index = 0; index < raw.length; index += 1) {
    bytes[index] = raw.charCodeAt(index)
  }
  return { blob: new Blob([bytes], { type: mime }), mime }
}

async function uploadDataUrl(bucket, dataUrl, folder) {
  if (!supabase || !dataUrl || !dataUrl.startsWith('data:')) return null

  await ensureSession()
  const { blob, mime } = dataUrlToBlob(dataUrl)
  const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg'
  const unique =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`
  const path = `${folder}/${unique}.${ext}`

  const { error } = await supabase.storage.from(bucket).upload(path, blob, {
    contentType: mime,
    upsert: false,
    cacheControl: '3600',
  })
  if (error) throw error
  return path
}

async function resolvePhotoUrl(bucket, path) {
  if (!supabase || !path) return null
  if (/^(https?:|data:|blob:)/.test(path)) return path

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, SIGNED_URL_TTL)
  if (error) {
    console.warn(`Gagal membuat signed URL (${bucket}):`, error.message)
    return null
  }
  return data?.signedUrl ?? null
}

function mapClaim(claim) {
  return {
    id: claim.id,
    name: claim.name,
    nim: claim.nim ?? '',
    phone: claim.phone,
    proof: claim.proof,
    status: claim.status,
    createdAt: claim.created_at ?? claim.createdAt,
  }
}

function mapInquiry(inquiry) {
  return {
    id: inquiry.id,
    name: inquiry.name,
    nim: inquiry.nim ?? '',
    phone: inquiry.phone,
    note: inquiry.note,
    photo: inquiry.photo ?? inquiry.photo_path ?? null,
    createdAt: inquiry.created_at ?? inquiry.createdAt,
  }
}

async function mapPublicReport(row) {
  const photo = await resolvePhotoUrl(REPORT_BUCKET, row.photo_path)
  const claimCount = Number(row.claim_count ?? 0)
  const claims =
    claimCount > 0
      ? Array.from({ length: claimCount }, (_, index) => ({
          id: index === claimCount - 1 ? row.latest_claim_id ?? 'CLM-DEMO' : undefined,
          status:
            index === claimCount - 1
              ? row.latest_claim_status ?? 'MENUNGGU_VERIFIKASI'
              : 'MENUNGGU_VERIFIKASI',
        }))
      : []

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
    photo,
    reporter: {
      name: row.reporter_name ?? 'Pengguna USU',
      nim: row.reporter_nim ?? '—',
      faculty: row.reporter_faculty ?? 'Civitas USU',
    },
    contact: {},
    claims,
    inquiries: [],
    reportedAt: row.reported_at,
    verifiedAt: row.verified_at,
    returnedAt: row.returned_at,
  }
}

async function mapAdminReport(row) {
  const photo = await resolvePhotoUrl(REPORT_BUCKET, row.photo_path)
  const inquiries = await Promise.all(
    (row.inquiries ?? []).map(async (inquiry) => ({
      ...mapInquiry(inquiry),
      photo: await resolvePhotoUrl(INQUIRY_BUCKET, inquiry.photo_path),
    })),
  )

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
    photo,
    reporter: row.reporter ?? {},
    contact: row.contact ?? {},
    reportedAt: row.reported_at,
    verifiedAt: row.verified_at,
    returnedAt: row.returned_at,
    claims: (row.claims ?? []).map(mapClaim),
    inquiries,
  }
}

export async function fetchPublicReports() {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('public_reports')
    .select('*')
    .order('reported_at', { ascending: false })

  if (error) throw error
  return Promise.all((data ?? []).map(mapPublicReport))
}

export async function fetchAdminReports() {
  if (!supabase) return []
  const { data, error } = await supabase.rpc('admin_list_reports')
  if (error) throw error

  const rows = Array.isArray(data) ? data : []
  return Promise.all(rows.map(mapAdminReport))
}

/**
 * Laporan milik sesi saat ini (termasuk yang masih pending atau ditolak),
 * tanpa kontak. Dipakai agar pengirim tetap bisa memantau laporannya.
 */
export async function fetchMyReports() {
  if (!supabase) return []
  const { data, error } = await supabase.rpc('my_reports')
  if (error) throw error

  const rows = Array.isArray(data) ? data : []
  return Promise.all(rows.map(mapPublicReport))
}

export async function submitReportRemote(report) {
  if (!supabase) return null
  await ensureSession()

  let photoPath = null
  if (report.photo) {
    try {
      photoPath = await uploadDataUrl(
        REPORT_BUCKET,
        report.photo,
        `reports/${report.id ?? 'baru'}`,
      )
    } catch (error) {
      console.warn('Foto laporan gagal diunggah:', error.message)
    }
  }

  const { data, error } = await supabase.rpc('submit_report', {
    p_payload: {
      id: report.id,
      type: report.type,
      name: report.name,
      category: report.category,
      location: report.location,
      event_date: report.date,
      description: report.description,
      photo_path: photoPath,
      reporter_name: report.reporter?.name ?? 'Pengguna USU',
      reporter_nim: report.reporter?.nim ?? null,
      reporter_faculty: report.reporter?.faculty ?? 'Civitas USU',
      contact_phone: report.contact?.phone ?? '',
      contact_email: report.contact?.email ?? null,
    },
  })
  if (error) throw error
  return data
}

export async function submitClaimRemote(reportId, claim) {
  if (!supabase) return null
  await ensureSession()

  const { data, error } = await supabase.rpc('submit_claim', {
    p_report_id: reportId,
    p_payload: {
      name: claim.name,
      nim: claim.nim,
      phone: claim.phone,
      proof: claim.proof,
    },
  })
  if (error) throw error
  return data
}

export async function submitInquiryRemote(reportId, inquiry) {
  if (!supabase) return null
  await ensureSession()

  let photoPath = null
  if (inquiry.photo) {
    try {
      photoPath = await uploadDataUrl(
        INQUIRY_BUCKET,
        inquiry.photo,
        `inquiries/${reportId}`,
      )
    } catch (error) {
      console.warn('Foto info penemuan gagal diunggah:', error.message)
    }
  }

  const { data, error } = await supabase.rpc('submit_inquiry', {
    p_report_id: reportId,
    p_payload: {
      name: inquiry.name,
      nim: inquiry.nim,
      phone: inquiry.phone,
      note: inquiry.note,
      photo_path: photoPath,
    },
  })
  if (error) throw error
  return data
}

export async function setReportStatusRemote(reportId, status, reason = null) {
  if (!supabase) return null
  const { data, error } = await supabase.rpc('admin_set_status', {
    p_report_id: reportId,
    p_status: status,
    p_reason: reason,
  })
  if (error) throw error
  return data
}

export async function deleteReportRemote(reportId) {
  if (!supabase) return null
  const { data, error } = await supabase.rpc('admin_delete_report', {
    p_report_id: reportId,
  })
  if (error) throw error
  return data
}

export async function resetDemoRemote(reports) {
  if (!supabase) return null
  const { data, error } = await supabase.rpc('admin_reset_demo', {
    p_reports: reports,
  })
  if (error) throw error
  return data
}

export async function fetchNotifications({ admin = false, userId = null } = {}) {
  if (!supabase) return []
  if (!admin && !userId) return []

  let query = supabase
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(30)

  query = admin
    ? query.eq('audience', 'ADMIN')
    : query.eq('audience', 'USER').eq('user_id', userId)

  const { data, error } = await query
  if (error) throw error

  return (data ?? []).map((item) => ({
    id: item.id,
    title: item.title,
    message: item.message,
    tone: item.tone,
    link: item.link,
    time: item.created_at,
    read: Boolean(item.read_at),
  }))
}

export async function markNotificationReadRemote(id) {
  if (!supabase) return null
  const { error } = await supabase.rpc('mark_notification_read', { p_id: id })
  if (error) throw error
  return true
}

export async function markAllNotificationsReadRemote(audience) {
  if (!supabase) return null
  const { error } = await supabase.rpc('mark_all_notifications_read', {
    p_audience: audience,
  })
  if (error) throw error
  return true
}
