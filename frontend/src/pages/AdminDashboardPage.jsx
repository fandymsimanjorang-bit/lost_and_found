import { useMemo, useState } from 'react'
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Eye,
  HandHeart,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageCircle,
  PackageSearch,
  RefreshCcw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import ThemeToggle from '../components/ThemeToggle'
import Modal from '../components/Modal'
import EmptyState from '../components/EmptyState'
import NotificationBell from '../components/NotificationBell'
import { StatusBadge, TypeBadge } from '../components/Badges'
import ItemPhoto from '../components/ItemPhoto'
import { useApp } from '../context/AppContext'
import { CATEGORIES, STATUS, STATUS_ORDER } from '../data/mockData'
import {
  formatDate,
  formatDateTime,
  initials,
  normalize,
  sortByNewest,
  timeAgo,
  typeMeta,
} from '../utils/helpers'

const TABS = [
  { key: 'ALL', label: 'Semua' },
  { key: STATUS.PENDING, label: 'Menunggu Verifikasi' },
  { key: STATUS.VERIFIED, label: 'Terverifikasi' },
  { key: STATUS.CLAIMING, label: 'Dalam Proses Klaim' },
  { key: STATUS.RETURNED, label: 'Barang Dikembalikan' },
  { key: STATUS.REJECTED, label: 'Ditolak' },
]

function buildWhatsAppUrl(phone, text) {
  const cleaned = String(phone || '').replace(/[^\d]/g, '')
  const normalized = cleaned.startsWith('0')
    ? `62${cleaned.slice(1)}`
    : cleaned.startsWith('62')
      ? cleaned
      : `62${cleaned}`
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`
}

function buildGmailUrl(email, subject, body) {
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: email,
    su: subject,
    body,
  })
  return `https://mail.google.com/mail/?${params.toString()}`
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim())
}

export default function AdminDashboardPage() {
  const {
    reports,
    adminNotifications,
    isAdmin,
    logout,
    updateStatus,
    deleteReport,
    resetDemo,
  } = useApp()
  const navigate = useNavigate()

  const [tab, setTab] = useState('ALL')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [detail, setDetail] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')

  const sorted = useMemo(() => [...reports].sort(sortByNewest), [reports])

  const counts = useMemo(() => {
    const base = { ALL: reports.length }
    STATUS_ORDER.forEach((status) => {
      base[status] = reports.filter((report) => report.status === status).length
    })
    return base
  }, [reports])

  const filtered = useMemo(() => {
    const term = normalize(search)
    return sorted.filter((report) => {
      if (tab !== 'ALL' && report.status !== tab) return false
      if (typeFilter !== 'all' && report.type !== typeFilter) return false
      if (term) {
        const haystack = [report.name, report.id, report.reporter?.name, report.location]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(term)) return false
      }
      return true
    })
  }, [sorted, tab, typeFilter, search])

  const stats = [
    {
      icon: PackageSearch,
      label: 'Total laporan',
      value: counts.ALL,
      tone: 'green',
      hint: 'Seluruh laporan masuk',
    },
    {
      icon: Clock3,
      label: 'Menunggu verifikasi',
      value: counts[STATUS.PENDING],
      tone: 'amber',
      hint: 'Perlu ditinjau admin',
    },
    {
      icon: HandHeart,
      label: 'Dalam proses klaim',
      value: counts[STATUS.CLAIMING],
      tone: 'purple',
      hint: 'Klaim sedang dicocokkan',
    },
    {
      icon: CheckCircle2,
      label: 'Barang dikembalikan',
      value: counts[STATUS.RETURNED],
      tone: 'blue',
      hint: 'Laporan selesai',
    },
  ]

  const pendingQueue = sorted.filter((report) => report.status === STATUS.PENDING).slice(0, 4)

  const categoryStats = useMemo(() => {
    const total = reports.length || 1
    return CATEGORIES.map((category) => {
      const count = reports.filter((report) => report.category === category).length
      return { category, count, percent: Math.round((count / total) * 100) }
    })
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
  }, [reports])

  const openConfirm = (action, report) => {
    setConfirm({ action, report })
    setReason('')
    setReasonError('')
  }

  const handleConfirm = () => {
    if (!confirm) return
    const { action, report } = confirm
    if (action === 'verify') updateStatus(report.id, STATUS.VERIFIED)
    if (action === 'return') updateStatus(report.id, STATUS.RETURNED)
    if (action === 'reject') {
      if (reason.trim().length < 10) {
        setReasonError('Alasan penolakan minimal 10 karakter agar pelapor memahami.')
        return
      }
      updateStatus(report.id, STATUS.REJECTED, { reason: reason.trim() })
    }
    if (action === 'delete') deleteReport(report.id)
    if (action === 'reset') resetDemo()
    setConfirm(null)
    setDetail(null)
  }

  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
  }

  if (!isAdmin) return null

  const dateLabel = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  const confirmCopy = {
    verify: {
      title: 'Verifikasi laporan ini?',
      subtitle: 'Laporan akan langsung dipublikasikan ke halaman pencarian publik.',
      icon: ShieldCheck,
      tone: 'success',
      cta: 'Ya, Verifikasi',
    },
    reject: {
      title: 'Tolak laporan',
      subtitle: 'Laporan tidak akan tampil publik. Berikan alasan yang jelas untuk pelapor.',
      icon: XCircle,
      tone: 'danger',
      cta: 'Tolak Laporan',
    },
    return: {
      title: 'Tandai barang dikembalikan?',
      subtitle:
        'Laporan tetap disimpan sebagai arsip dengan status Barang Dikembalikan dan tidak dihapus otomatis. Hapus manual hanya jika laporan tidak valid.',
      icon: BadgeCheck,
      tone: 'success',
      cta: 'Ya, Tandai Selesai',
    },
    delete: {
      title: 'Hapus laporan secara permanen?',
      subtitle:
        'Gunakan hanya untuk laporan spam, duplikat, atau tidak valid. Laporan yang sudah selesai sebaiknya diarsipkan, bukan dihapus.',
      icon: Trash2,
      tone: 'danger',
      cta: 'Hapus Permanen',
    },
    reset: {
      title: 'Reset seluruh data demo?',
      subtitle: 'Semua perubahan (laporan baru, klaim, status) akan dikembalikan ke data awal.',
      icon: RotateCcw,
      tone: 'warning',
      cta: 'Reset Data Demo',
    },
  }

  const activeConfirm = confirm ? confirmCopy[confirm.action] : null

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div className="admin-header__inner">
          <div className="admin-header__brand">
            <Logo />
            <span className="admin-chip">
              <LayoutDashboard size={14} /> Panel Admin
            </span>
          </div>
          <div className="admin-header__actions">
            <Link to="/" className="admin-header__link">
              <ExternalLink size={16} /> Lihat situs
            </Link>
            <ThemeToggle />
            <NotificationBell scope="admin" />
            <div className="admin-user">
              <span className="avatar avatar--sm">AD</span>
              <div>
                <strong>Admin Lost &amp; Found</strong>
                <span>admin@usu.ac.id</span>
              </div>
            </div>
            <button type="button" className="icon-btn" onClick={handleLogout} title="Keluar" aria-label="Keluar">
              <LogOut size={19} />
            </button>
          </div>
        </div>
      </header>

      <main className="admin-main">
        <div className="container">
          <div className="admin-welcome">
            <div>
              <span className="eyebrow">
                <LayoutDashboard size={14} /> Dashboard
              </span>
              <h1>Selamat datang, Admin 👋</h1>
              <p>{dateLabel} · Berikut ringkasan aktivitas Lost &amp; Found kampus.</p>
            </div>
            <div className="admin-welcome__actions">
              <button type="button" className="btn btn--outline btn--sm" onClick={() => setConfirm({ action: 'reset' })}>
                <RefreshCcw size={16} /> Reset data demo
              </button>
              <Link to="/barang" className="btn btn--primary btn--sm">
                <Eye size={16} /> Lihat halaman publik
              </Link>
            </div>
          </div>

          <div className="admin-stats">
            {stats.map((stat) => {
              const Icon = stat.icon
              return (
                <div className={`admin-stat admin-stat--${stat.tone}`} key={stat.label}>
                  <span className="admin-stat__icon">
                    <Icon size={21} />
                  </span>
                  <div>
                    <span>{stat.label}</span>
                    <strong>{stat.value}</strong>
                    <small>{stat.hint}</small>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="admin-grid">
            <section className="admin-panel admin-panel--table">
              <div className="admin-panel__head">
                <div>
                  <h2>Daftar laporan</h2>
                  <p>{filtered.length} laporan ditampilkan</p>
                </div>
                <div className="admin-panel__tools">
                  <div className="admin-search">
                    <Search size={16} />
                    <input
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Cari barang, ID, pelapor…"
                      aria-label="Cari laporan"
                    />
                    {search && (
                      <button type="button" onClick={() => setSearch('')} aria-label="Hapus pencarian">
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <select
                    className="select select--sm"
                    value={typeFilter}
                    onChange={(event) => setTypeFilter(event.target.value)}
                    aria-label="Filter tipe laporan"
                  >
                    <option value="all">Semua tipe</option>
                    <option value="hilang">Barang hilang</option>
                    <option value="ditemukan">Barang ditemukan</option>
                  </select>
                </div>
              </div>

              <div className="admin-tabs" role="tablist" aria-label="Filter status laporan">
                {TABS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.key}
                    className={`admin-tabs__btn ${tab === item.key ? 'is-active' : ''}`}
                    onClick={() => setTab(item.key)}
                  >
                    {item.label}
                    <span>{counts[item.key] ?? 0}</span>
                  </button>
                ))}
              </div>

              {filtered.length === 0 ? (
                <EmptyState
                  icon={Inbox}
                  title="Tidak ada laporan"
                  description="Belum ada laporan yang cocok dengan filter atau pencarian saat ini."
                  action={
                    <button
                      type="button"
                      className="btn btn--outline btn--sm"
                      onClick={() => {
                        setTab('ALL')
                        setTypeFilter('all')
                        setSearch('')
                      }}
                    >
                      Reset filter
                    </button>
                  }
                />
              ) : (
                <>
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Barang</th>
                          <th>Tipe</th>
                          <th>Pelapor</th>
                          <th>Tanggal</th>
                          <th>Status</th>
                          <th className="admin-table__actions">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map((report) => (
                          <tr key={report.id}>
                            <td>
                              <div className="admin-item">
                                <ItemPhoto report={report} variant="thumb" />
                                <div>
                                  <strong>{report.name}</strong>
                                  <span>{report.id}</span>
                                </div>
                              </div>
                            </td>
                            <td>
                              <TypeBadge type={report.type} />
                            </td>
                            <td>
                              <div className="admin-reporter">
                                <strong>{report.reporter?.name}</strong>
                                <span>{report.reporter?.nim ?? '—'}</span>
                              </div>
                            </td>
                            <td>
                              <span className="admin-date">{formatDate(report.date)}</span>
                            </td>
                            <td>
                              <StatusBadge status={report.status} short />
                            </td>
                            <td>
                              <div className="row-actions">
                                <button
                                  type="button"
                                  className="icon-btn icon-btn--sm"
                                  title="Lihat detail"
                                  aria-label={`Lihat detail ${report.name}`}
                                  onClick={() => setDetail(report)}
                                >
                                  <Eye size={16} />
                                </button>
                                {report.status === STATUS.PENDING && (
                                  <button
                                    type="button"
                                    className="icon-btn icon-btn--sm icon-btn--success"
                                    title="Verifikasi"
                                    aria-label={`Verifikasi ${report.name}`}
                                    onClick={() => openConfirm('verify', report)}
                                  >
                                    <CheckCircle2 size={16} />
                                  </button>
                                )}
                                {(report.status === STATUS.PENDING || report.status === STATUS.VERIFIED) && (
                                  <button
                                    type="button"
                                    className="icon-btn icon-btn--sm icon-btn--danger"
                                    title="Tolak"
                                    aria-label={`Tolak ${report.name}`}
                                    onClick={() => openConfirm('reject', report)}
                                  >
                                    <XCircle size={16} />
                                  </button>
                                )}
                                {(report.status === STATUS.CLAIMING || report.status === STATUS.VERIFIED) && (
                                  <button
                                    type="button"
                                    className="icon-btn icon-btn--sm icon-btn--success"
                                    title="Tandai dikembalikan"
                                    aria-label={`Tandai ${report.name} dikembalikan`}
                                    onClick={() => openConfirm('return', report)}
                                  >
                                    <BadgeCheck size={16} />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="icon-btn icon-btn--sm icon-btn--danger"
                                  title="Hapus"
                                  aria-label={`Hapus ${report.name}`}
                                  onClick={() => openConfirm('delete', report)}
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="admin-mobile-list">
                    {filtered.map((report) => (
                      <article className="admin-mobile-card" key={report.id}>
                        <div className="admin-mobile-card__top">
                          <ItemPhoto report={report} variant="thumb" />
                          <div>
                            <strong>{report.name}</strong>
                            <span>
                              {report.id} · {report.reporter?.name}
                            </span>
                            <div className="admin-mobile-card__pills">
                              <TypeBadge type={report.type} />
                              <StatusBadge status={report.status} short />
                            </div>
                          </div>
                        </div>
                        <div className="admin-mobile-card__foot">
                          <span>{formatDate(report.date)}</span>
                          <div className="row-actions">
                            <button type="button" className="btn btn--outline btn--sm" onClick={() => setDetail(report)}>
                              <Eye size={15} /> Detail
                            </button>
                            {report.status === STATUS.PENDING && (
                              <button type="button" className="btn btn--primary btn--sm" onClick={() => openConfirm('verify', report)}>
                                Verifikasi
                              </button>
                            )}
                            {(report.status === STATUS.CLAIMING || report.status === STATUS.VERIFIED) && (
                              <button type="button" className="btn btn--primary btn--sm" onClick={() => openConfirm('return', report)}>
                                Sudah kembali
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </section>

            <aside className="admin-side">
              <section className="admin-panel">
                <div className="admin-panel__head admin-panel__head--compact">
                  <div>
                    <h2>Antrian verifikasi</h2>
                    <p>{counts[STATUS.PENDING]} laporan menunggu</p>
                  </div>
                  <span className="admin-panel__badge">{counts[STATUS.PENDING]}</span>
                </div>

                {pendingQueue.length === 0 ? (
                  <div className="admin-empty-mini">
                    <CheckCircle2 size={22} />
                    <p>Semua laporan sudah ditinjau. Kerja bagus!</p>
                  </div>
                ) : (
                  <ul className="queue-list">
                    {pendingQueue.map((report) => (
                      <li key={report.id}>
                        <button type="button" onClick={() => setDetail(report)}>
                          <ItemPhoto report={report} variant="thumb" />
                          <div>
                            <strong>{report.name}</strong>
                            <span>
                              {report.reporter?.name} · {timeAgo(report.reportedAt)}
                            </span>
                          </div>
                          <ArrowRight size={16} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <Link to="/barang" className="admin-panel__link">
                  Lihat semua laporan publik <ArrowRight size={14} />
                </Link>
              </section>

              <section className="admin-panel">
                <div className="admin-panel__head admin-panel__head--compact">
                  <div>
                    <h2>Distribusi kategori</h2>
                    <p>Berdasarkan seluruh laporan</p>
                  </div>
                  <TrendingUp size={18} className="admin-panel__icon" />
                </div>
                <ul className="bar-chart">
                  {categoryStats.map((item) => (
                    <li key={item.category}>
                      <div className="bar-chart__label">
                        <span>{item.category}</span>
                        <strong>{item.count}</strong>
                      </div>
                      <div className="bar-chart__track">
                        <span style={{ width: `${Math.max(item.percent, 6)}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="admin-panel">
                <div className="admin-panel__head admin-panel__head--compact">
                  <div>
                    <h2>Aktivitas terbaru</h2>
                    <p>Aktivitas admin</p>
                  </div>
                  <Clock3 size={18} className="admin-panel__icon" />
                </div>
                <ul className="activity-list">
                  {adminNotifications.slice(0, 4).map((item) => (
                    <li key={item.id}>
                      <span className={`activity-dot activity-dot--${item.tone}`} />
                      <div>
                        <strong>{item.title}</strong>
                        <span>{item.message}</span>
                        <small>{timeAgo(item.time)}</small>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </aside>
          </div>
        </div>
      </main>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.name ?? 'Detail laporan'}
        subtitle={detail ? `${detail.id} · ${formatDateTime(detail.reportedAt)}` : ''}
        icon={Eye}
        size="lg"
        footer={
          detail && (
            <>
              {detail.contact?.phone && (
                <a
                  href={buildWhatsAppUrl(
                    detail.contact.phone,
                    `Halo ${detail.reporter?.name ?? 'Kak'}, kami dari Admin Campus Lost & Found USU. Ada kabar terkait laporan "${detail.name}" (${detail.id}) yang kamu laporkan. Silakan balas pesan ini untuk konfirmasi kecocokan dan proses serah terima barang ya.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--outline"
                >
                  <MessageCircle size={17} /> WA Pelapor
                </a>
              )}
              {isValidEmail(detail.contact?.email) && (
                <a
                  href={buildGmailUrl(
                    detail.contact.email,
                    `Kabar laporan "${detail.name}" (${detail.id}) - Campus Lost & Found USU`,
                    `Halo ${detail.reporter?.name ?? 'Kak'},\n\nKami dari Admin Campus Lost & Found USU. Ada kabar terkait laporan "${detail.name}" (${detail.id}) yang kamu laporkan.\n\nSilakan balas email ini untuk konfirmasi kecocokan dan proses serah terima barang ya.\n\nTerima kasih.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--outline"
                >
                  <Mail size={17} /> Gmail Pelapor
                </a>
              )}
              <button type="button" className="btn btn--outline" onClick={() => setDetail(null)}>
                Tutup
              </button>
              {detail.status === STATUS.PENDING && (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => openConfirm('verify', detail)}
                >
                  <ShieldCheck size={17} /> Verifikasi laporan
                </button>
              )}
              {(detail.status === STATUS.CLAIMING || detail.status === STATUS.VERIFIED) && (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => openConfirm('return', detail)}
                >
                  <BadgeCheck size={17} /> Tandai dikembalikan
                </button>
              )}
              {(detail.status === STATUS.PENDING || detail.status === STATUS.VERIFIED) && (
                <button
                  type="button"
                  className="btn btn--danger"
                  onClick={() => openConfirm('reject', detail)}
                >
                  <XCircle size={17} /> Tolak
                </button>
              )}
            </>
          )
        }
      >
        {detail && (
          <div className="admin-detail">
            <div className="admin-detail__top">
              <ItemPhoto report={detail} variant="detail-thumb" />
              <div className="admin-detail__summary">
                <div className="admin-detail__pills">
                  <TypeBadge type={detail.type} />
                  <StatusBadge status={detail.status} />
                </div>
                <p>{detail.description}</p>
              </div>
            </div>

            <div className="admin-detail__grid">
              <div>
                <span>Kategori</span>
                <strong>{detail.category}</strong>
              </div>
              <div>
                <span>Lokasi</span>
                <strong>{detail.location}</strong>
              </div>
              <div>
                <span>Tanggal kejadian</span>
                <strong>{formatDate(detail.date)}</strong>
              </div>
              <div>
                <span>Pelapor</span>
                <strong>{detail.reporter?.name}</strong>
              </div>
              <div>
                <span>NIM</span>
                <strong>{detail.reporter?.nim ?? '—'}</strong>
              </div>
              <div>
                <span>Kontak (admin)</span>
                <strong>{detail.contact?.phone}</strong>
              </div>
            </div>

            {detail.rejectionReason && (
              <div className="admin-detail__notice admin-detail__notice--danger">
                <XCircle size={17} />
                <div>
                  <strong>Alasan penolakan</strong>
                  <p>{detail.rejectionReason}</p>
                </div>
              </div>
            )}

            <div className="admin-detail__claims">
              <h4>
                <HandHeart size={17} /> Klaim diajukan ({detail.claims?.length ?? 0})
              </h4>
              {detail.claims?.length > 0 ? (
                <ul>
                  {detail.claims.map((claim) => (
                    <li key={claim.id}>
                      <div className="admin-claim__head">
                        <span className="avatar avatar--sm">{initials(claim.name)}</span>
                        <div>
                          <strong>{claim.name}</strong>
                          <span>
                            {claim.nim} · {claim.phone}
                          </span>
                        </div>
                        <span className="chip chip--soft">{claim.status === 'DISETUJUI' ? 'Disetujui' : 'Ditinjau'}</span>
                      </div>
                      <p>{claim.proof}</p>
                      <small>{formatDateTime(claim.createdAt)}</small>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="admin-detail__muted">Belum ada klaim untuk laporan ini.</p>
              )}
            </div>

            {(detail.type === 'hilang' || detail.inquiries?.length > 0) && (
              <div className="admin-detail__claims">
                <h4>
                  <MessageCircle size={17} /> Info penemuan dari pengguna (
                  {detail.inquiries?.length ?? 0})
                </h4>
                {detail.inquiries?.length > 0 ? (
                  <ul>
                    {detail.inquiries.map((item) => (
                      <li key={item.id}>
                        <div className="admin-claim__head">
                          <span className="avatar avatar--sm">{initials(item.name)}</span>
                          <div>
                            <strong>{item.name}</strong>
                            <span>
                              {item.nim} · {item.phone}
                            </span>
                          </div>
                          {item.phone && (
                            <a
                              href={buildWhatsAppUrl(
                                item.phone,
                                `Halo ${item.name}, kami dari Admin Campus Lost & Found USU. Terima kasih atas info penemuan terkait "${detail.name}" (${detail.id}). Boleh kami konfirmasi detail barangnya?`,
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn--outline btn--sm"
                            >
                              <MessageCircle size={14} /> WA Penemu
                            </a>
                          )}
                          {isValidEmail(item.email) && (
                            <a
                              href={buildGmailUrl(
                                item.email,
                                `Konfirmasi info penemuan "${detail.name}" (${detail.id}) - Campus Lost & Found USU`,
                                `Halo ${item.name},\n\nKami dari Admin Campus Lost & Found USU. Terima kasih atas info penemuan terkait "${detail.name}" (${detail.id}).\n\nBoleh kami konfirmasi detail barangnya? Silakan balas email ini ya.\n\nTerima kasih.`,
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn--outline btn--sm"
                            >
                              <Mail size={14} /> Gmail Penemu
                            </a>
                          )}
                        </div>
                        <p>{item.note}</p>
                        {item.photo && (
                          <div style={{ marginTop: '8px' }}>
                            <ItemPhoto
                              report={{
                                id: item.id,
                                name: `Bukti penemuan - ${item.name}`,
                                photo: item.photo,
                              }}
                              variant="detail-thumb"
                            />
                          </div>
                        )}
                        <small>{formatDateTime(item.createdAt)}</small>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="admin-detail__muted">
                    Belum ada pengguna yang melaporkan menemukan barang ini.
                  </p>
                )}
              </div>
            )}

            <p className="admin-detail__note">
              <ShieldCheck size={14} /> Kontak hanya ditampilkan di panel admin untuk
              keperluan verifikasi klaim.
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title={activeConfirm?.title}
        subtitle={activeConfirm?.subtitle}
        icon={activeConfirm?.icon}
        tone={activeConfirm?.tone}
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={() => setConfirm(null)}>
              Batal
            </button>
            <button
              type="button"
              className={`btn ${activeConfirm?.tone === 'danger' ? 'btn--danger' : 'btn--primary'}`}
              onClick={handleConfirm}
            >
              {activeConfirm?.cta}
            </button>
          </>
        }
      >
        {confirm && (
          <div className="confirm-body">
            <div className="confirm-summary">
              <ItemPhoto report={confirm.report} variant="thumb" />
              <div>
                <strong>{confirm.report?.name ?? 'Seluruh data demo'}</strong>
                <span>
                  {confirm.report
                    ? `${confirm.report.id} · ${typeMeta(confirm.report.type).label}`
                    : 'Laporan, klaim, dan notifikasi'}
                </span>
              </div>
            </div>

            {confirm.action === 'reject' && (
              <label className={`field ${reasonError ? 'has-error' : ''}`}>
                <span className="field__label">Alasan penolakan *</span>
                <textarea
                  className="textarea"
                  rows={3}
                  value={reason}
                  onChange={(event) => {
                    setReason(event.target.value)
                    setReasonError('')
                  }}
                  placeholder="Contoh: Deskripsi terlalu umum dan tidak ada ciri khusus barang."
                />
                {reasonError && <span className="field__error">{reasonError}</span>}
                <span className="field__hint">Alasan akan tampil pada halaman detail laporan.</span>
              </label>
            )}

            {confirm.action === 'delete' && (
              <div className="admin-detail__notice admin-detail__notice--danger">
                <XCircle size={17} />
                <p>Data yang dihapus tidak dapat dikembalikan pada prototype ini.</p>
              </div>
            )}

            {confirm.action === 'reset' && (
              <div className="admin-detail__notice">
                <RefreshCcw size={17} />
                <p>
                  Gunakan fitur ini sebelum presentasi untuk mengembalikan data dummy ke
                  kondisi awal.
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}