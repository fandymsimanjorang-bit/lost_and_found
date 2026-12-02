import { STATUS, STATUS_META, TYPE_META } from '../data/mockData'

export function formatDate(value, options = {}) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  }).format(date)
}

export function formatDateLong(value) {
  return formatDate(value, { day: 'numeric', month: 'long', year: 'numeric' })
}

export function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function timeAgo(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const diff = Date.now() - date.getTime()
  const minutes = Math.round(diff / 60000)
  if (minutes < 1) return 'Baru saja'
  if (minutes < 60) return `${minutes} menit lalu`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} jam lalu`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} hari lalu`
  return formatDate(date)
}

export function statusMeta(status) {
  return STATUS_META[status] ?? { label: status, short: status, tone: 'neutral' }
}

export function typeMeta(type) {
  return TYPE_META[type] ?? { label: type, short: type, tone: 'neutral' }
}

export function maskPhone(phone) {
  if (!phone) return '—'
  const clean = String(phone).replace(/\s+/g, '')
  if (clean.length < 8) return '••••••••'
  return `${clean.slice(0, 4)}••••${clean.slice(-3)}`
}

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export function normalize(text = '') {
  return String(text).toLowerCase().trim()
}

export function nextReportId(reports) {
  const year = new Date().getFullYear()
  const numbers = reports
    .map((report) => Number(String(report.id).split('-').pop()))
    .filter((value) => Number.isFinite(value))
  const next = (numbers.length ? Math.max(...numbers) : 0) + 1
  return `CLF-${year}-${String(next).padStart(4, '0')}`
}

export function isPublicStatus(status) {
  return status !== STATUS.PENDING && status !== STATUS.REJECTED
}

export function sortByNewest(a, b) {
  return new Date(b.reportedAt ?? b.date) - new Date(a.reportedAt ?? a.date)
}

export function whatsappLink(phone, message = '') {
  const clean = String(phone ?? '').replace(/\D/g, '')
  const normalized = clean.startsWith('0') ? `62${clean.slice(1)}` : clean
  return `https://wa.me/${normalized}${message ? `?text=${encodeURIComponent(message)}` : ''}`
}
