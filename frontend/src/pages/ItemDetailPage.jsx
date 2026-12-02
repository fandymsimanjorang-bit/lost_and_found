import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Copy,
  Eye,
  Hash,
  HandHeart,
  Info,
  LockKeyhole,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Tag,
  User,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { StatusBadge, TypeBadge } from '../components/Badges'
import EmptyState from '../components/EmptyState'
import ItemCard from '../components/ItemCard'
import ItemPhoto from '../components/ItemPhoto'
import Modal from '../components/Modal'
import { useApp } from '../context/AppContext'
import { STATUS } from '../data/mockData'
import {
  formatDate,
  formatDateLong,
  formatDateTime,
  initials,
  isPublicStatus,
  maskPhone,
  whatsappLink,
} from '../utils/helpers'

const EMPTY_CLAIM = { name: '', nim: '', phone: '', proof: '' }

function validateClaim(form) {
  const errors = {}
  if (form.name.trim().length < 3) errors.name = 'Nama lengkap minimal 3 karakter.'
  if (!/^\d{8,15}$/.test(form.nim.trim())) errors.nim = 'NIM harus berupa 8–15 digit angka.'
  if (!/^(\+?62|0)8\d{8,12}$/.test(form.phone.replace(/[\s-]/g, '')))
    errors.phone = 'Masukkan nomor WhatsApp yang valid, contoh 081234567890.'
  if (form.proof.trim().length < 20)
    errors.proof = 'Ceritakan bukti kepemilikan minimal 20 karakter agar admin dapat memverifikasi.'
  return errors
}

export default function ItemDetailPage() {
  const { id } = useParams()
  const { reports, submitClaim, pushToast } = useApp()
  const report = reports.find((item) => item.id === id)

  const [contactOpen, setContactOpen] = useState(false)
  const [claimOpen, setClaimOpen] = useState(false)
  const [contactRevealed, setContactRevealed] = useState(false)
  const [claimForm, setClaimForm] = useState(EMPTY_CLAIM)
  const [claimErrors, setClaimErrors] = useState({})
  const [claimDone, setClaimDone] = useState(false)

  const related = useMemo(() => {
    if (!report) return []
    return reports
      .filter(
        (item) =>
          item.id !== report.id &&
          item.category === report.category &&
          isPublicStatus(item.status),
      )
      .slice(0, 3)
  }, [reports, report])

  if (!report) {
    return (
      <div className="page">
        <div className="container section">
          <EmptyState
            title="Laporan tidak ditemukan"
            description="Laporan mungkin sudah dihapus atau tautan yang kamu buka tidak valid."
            action={
              <Link to="/barang" className="btn btn--primary btn--sm">
                Kembali ke daftar barang
              </Link>
            }
          />
        </div>
      </div>
    )
  }

  const isPending = report.status === STATUS.PENDING
  const isRejected = report.status === STATUS.REJECTED
  const isReturned = report.status === STATUS.RETURNED
  const isClaiming = report.status === STATUS.CLAIMING
  const isVerified = report.status === STATUS.VERIFIED
  const canClaim = report.type === 'ditemukan' && isVerified
  const canContact = isPublicStatus(report.status)
  const latestClaim = report.claims?.[report.claims.length - 1]

  const timeline = [
    {
      title: 'Laporan dibuat',
      text: `${formatDateTime(report.reportedAt)} · oleh ${report.reporter?.name ?? 'pelapor'}`,
      done: true,
    },
    {
      title: 'Verifikasi admin',
      text: report.verifiedAt
        ? `Diverifikasi pada ${formatDateTime(report.verifiedAt)}`
        : isRejected
          ? 'Laporan tidak lolos verifikasi'
          : 'Sedang menunggu pemeriksaan admin',
      done: Boolean(report.verifiedAt),
      active: isPending,
      danger: isRejected,
    },
    {
      title: 'Pengajuan klaim',
      text:
        report.claims?.length > 0
          ? `${report.claims.length} klaim diajukan · ${latestClaim?.status === 'DISETUJUI' ? 'disetujui' : 'sedang ditinjau'}`
          : 'Belum ada klaim yang diajukan',
      done: report.claims?.length > 0,
      active: isClaiming,
    },
    {
      title: 'Barang dikembalikan',
      text: report.returnedAt
        ? `Selesai pada ${formatDateTime(report.returnedAt)}`
        : 'Menunggu penyerahan barang kepada pemilik',
      done: isReturned,
    },
  ]

  const handleClaimChange = (event) => {
    const { name, value } = event.target
    setClaimForm((current) => ({ ...current, [name]: value }))
    setClaimErrors((current) => ({ ...current, [name]: undefined }))
  }

  const handleClaimSubmit = (event) => {
    event.preventDefault()
    const errors = validateClaim(claimForm)
    setClaimErrors(errors)
    if (Object.keys(errors).length > 0) return
    submitClaim(report.id, { ...claimForm })
    setClaimDone(true)
    setClaimForm(EMPTY_CLAIM)
  }

  const closeClaim = () => {
    setClaimOpen(false)
    setClaimDone(false)
  }

  const revealContact = () => {
    setContactRevealed(true)
    pushToast('Kontak ditampilkan. Akses kontak tercatat untuk keamanan.', 'info')
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      pushToast('Tautan laporan berhasil disalin.', 'success')
    } catch {
      pushToast('Tidak dapat menyalin tautan di browser ini.', 'warning')
    }
  }

  return (
    <div className="page page--detail">
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Beranda</Link>
          <span>/</span>
          <Link to="/barang">Barang</Link>
          <span>/</span>
          <span className="breadcrumb__current">{report.name}</span>
        </nav>

        {(isPending || isRejected) && (
          <div className={`notice notice--${isRejected ? 'danger' : 'warning'}`}>
            <span className="notice__icon">
              {isRejected ? <ShieldAlert size={20} /> : <Clock3 size={20} />}
            </span>
            <div>
              <strong>
                {isRejected ? 'Laporan ini ditolak oleh admin' : 'Laporan sedang menunggu verifikasi'}
              </strong>
              <p>
                {isRejected
                  ? report.rejectionReason ||
                    'Laporan belum memenuhi kriteria publikasi. Silakan hubungi admin untuk informasi lebih lanjut.'
                  : 'Laporan belum tampil di pencarian publik. Admin akan meninjau dalam 1×24 jam.'}
              </p>
            </div>
          </div>
        )}

        <div className="detail-grid">
          <div className="detail-main">
            <div className="detail-photo-card">
              <ItemPhoto report={report} variant="detail" />
              <div className="detail-photo-card__pills">
                <TypeBadge type={report.type} />
                <StatusBadge status={report.status} />
              </div>
            </div>

            <article className="detail-card">
              <div className="detail-card__head">
                <div>
                  <span className="eyebrow">Detail barang</span>
                  <h1>{report.name}</h1>
                </div>
                <span className="report-id">
                  <Hash size={13} /> {report.id}
                </span>
              </div>

              <div className="detail-meta">
                <span>
                  <MapPin size={16} /> {report.location}
                </span>
                <span>
                  <CalendarDays size={16} /> {formatDateLong(report.date)}
                </span>
                <span>
                  <Tag size={16} /> {report.category}
                </span>
              </div>

              <div className="detail-section">
                <h2>Deskripsi barang</h2>
                <p>{report.description}</p>
              </div>

              {report.claims?.length > 0 && (
                <div className="claim-summary">
                  <span className="claim-summary__icon">
                    <HandHeart size={18} />
                  </span>
                  <div>
                    <strong>
                      {isReturned ? 'Klaim telah diselesaikan' : 'Ada klaim aktif untuk barang ini'}
                    </strong>
                    <p>
                      {isReturned
                        ? 'Barang sudah diserahkan kepada pemilik yang terverifikasi.'
                        : 'Admin sedang mencocokkan bukti kepemilikan dengan pelapor.'}
                    </p>
                  </div>
                </div>
              )}
            </article>

            <section className="detail-card">
              <h2 className="detail-card__title">
                <Clock3 size={19} /> Riwayat status laporan
              </h2>
              <ol className="timeline">
                {timeline.map((step) => (
                  <li
                    key={step.title}
                    className={`timeline__item ${step.done ? 'is-done' : ''} ${
                      step.active ? 'is-active' : ''
                    } ${step.danger ? 'is-danger' : ''}`}
                  >
                    <span className="timeline__dot">
                      {step.done ? <CheckCircle2 size={15} /> : <span />}
                    </span>
                    <div>
                      <strong>{step.title}</strong>
                      <p>{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <div className="safety-note">
              <ShieldCheck size={20} />
              <div>
                <strong>Transaksi aman</strong>
                <p>
                  Lakukan serah terima di area kampus yang ramai atau di kantor keamanan.
                  Jangan mengirim uang atau data pribadi sebelum barang diverifikasi.
                </p>
              </div>
            </div>
          </div>

          <aside className="detail-aside">
            <div className="detail-side-card">
              <h3>Informasi laporan</h3>
              <dl className="info-list">
                <div>
                  <dt>
                    <Tag size={15} /> Kategori
                  </dt>
                  <dd>{report.category}</dd>
                </div>
                <div>
                  <dt>
                    <MapPin size={15} /> Lokasi
                  </dt>
                  <dd>{report.location}</dd>
                </div>
                <div>
                  <dt>
                    <CalendarDays size={15} /> Tanggal kejadian
                  </dt>
                  <dd>{formatDate(report.date)}</dd>
                </div>
                <div>
                  <dt>
                    <Clock3 size={15} /> Dilaporkan
                  </dt>
                  <dd>{formatDateTime(report.reportedAt)}</dd>
                </div>
                <div>
                  <dt>
                    <Hash size={15} /> ID laporan
                  </dt>
                  <dd>{report.id}</dd>
                </div>
              </dl>

              <div className="detail-side-actions">
                {canClaim && (
                  <button type="button" className="btn btn--primary btn--block" onClick={() => setClaimOpen(true)}>
                    <HandHeart size={18} /> Ajukan Klaim Barang
                  </button>
                )}
                {isClaiming && (
                  <button type="button" className="btn btn--primary btn--block" disabled>
                    <Clock3 size={18} /> Klaim Sedang Ditinjau
                  </button>
                )}
                {isReturned && (
                  <button type="button" className="btn btn--primary btn--block" disabled>
                    <BadgeCheck size={18} /> Barang Sudah Dikembalikan
                  </button>
                )}
                {canContact ? (
                  <button type="button" className="btn btn--outline btn--block" onClick={() => setContactOpen(true)}>
                    <MessageCircle size={18} />
                    {report.type === 'hilang' ? 'Saya Menemukan Barang Ini' : 'Hubungi Pelapor'}
                  </button>
                ) : (
                  <button type="button" className="btn btn--outline btn--block" disabled>
                    <LockKeyhole size={18} /> Kontak belum tersedia
                  </button>
                )}
                <button type="button" className="btn btn--ghost btn--block" onClick={copyLink}>
                  <Copy size={17} /> Salin tautan laporan
                </button>
              </div>

              <p className="detail-side-note">
                <Info size={14} /> Kontak pelapor hanya dibuka setelah kamu menekan tombol
                hubungi. Data akses tercatat.
              </p>
            </div>

            <div className="reporter-card">
              <div className="reporter-card__head">
                <span className="avatar avatar--lg">{initials(report.reporter?.name)}</span>
                <div>
                  <span className="reporter-card__label">Pelapor</span>
                  <strong>{report.reporter?.name ?? 'Pengguna USU'}</strong>
                  <span className="reporter-card__sub">
                    {report.reporter?.faculty ?? 'Civitas USU'}
                    {report.reporter?.nim && report.reporter.nim !== '—' ? ` · ${report.reporter.nim}` : ''}
                  </span>
                </div>
              </div>
              <div className="reporter-card__contact">
                <span>
                  <LockKeyhole size={14} /> {maskPhone(report.contact?.phone)}
                </span>
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => {
                    setContactRevealed(false)
                    setContactOpen(true)
                  }}
                  disabled={!canContact}
                >
                  <Eye size={14} /> Lihat kontak
                </button>
              </div>
              <div className="reporter-card__badges">
                <span className="chip chip--soft">
                  <BadgeCheck size={14} /> Pelapor terverifikasi
                </span>
                <span className="chip chip--soft">
                  <ShieldCheck size={14} /> Data terlindungi
                </span>
              </div>
            </div>
          </aside>
        </div>

        {related.length > 0 && (
          <section className="related-section">
            <div className="section-head">
              <div>
                <span className="eyebrow">Laporan serupa</span>
                <h2>Barang lain di kategori {report.category}</h2>
              </div>
              <Link to={`/barang?kategori=${encodeURIComponent(report.category)}`} className="btn btn--outline btn--sm">
                Lihat semua <ArrowRight size={16} />
              </Link>
            </div>
            <div className="item-grid">
              {related.map((item) => (
                <ItemCard key={item.id} report={item} />
              ))}
            </div>
          </section>
        )}

        <div className="detail-back">
          <Link to="/barang" className="btn btn--ghost btn--sm">
            <ArrowLeft size={16} /> Kembali ke daftar barang
          </Link>
        </div>
      </div>

      <Modal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        title="Kontak pelapor"
        subtitle="Informasi kontak dilindungi dan hanya untuk keperluan klaim."
        icon={ShieldCheck}
        tone="success"
        footer={
          <button type="button" className="btn btn--outline" onClick={() => setContactOpen(false)}>
            Tutup
          </button>
        }
      >
        <div className="contact-modal">
          <div className="contact-modal__person">
            <span className="avatar avatar--lg">{initials(report.reporter?.name)}</span>
            <div>
              <strong>{report.reporter?.name}</strong>
              <span>
                {report.reporter?.faculty} · {report.type === 'hilang' ? 'Pemilik barang' : 'Penemu barang'}
              </span>
            </div>
          </div>

          <div className="contact-modal__privacy">
            <LockKeyhole size={17} />
            <p>
              Nomor telepon tidak ditampilkan di halaman publik. Jangan sebarkan kontak ini
              di luar keperluan pengembalian barang.
            </p>
          </div>

          {!contactRevealed ? (
            <div className="contact-modal__locked">
              <span className="contact-modal__masked">{maskPhone(report.contact?.phone)}</span>
              <button type="button" className="btn btn--primary" onClick={revealContact}>
                <Eye size={17} /> Tampilkan Kontak
              </button>
              <small>Akses kontak akan dicatat oleh sistem.</small>
            </div>
          ) : (
            <div className="contact-modal__revealed">
              <a href={`tel:${report.contact?.phone}`} className="contact-line">
                <span>
                  <Phone size={16} /> Nomor telepon
                </span>
                <strong>{report.contact?.phone}</strong>
              </a>
              <a href={`mailto:${report.contact?.email}`} className="contact-line">
                <span>
                  <Mail size={16} /> Email kampus
                </span>
                <strong>{report.contact?.email}</strong>
              </a>
              <a
                href={whatsappLink(
                  report.contact?.phone,
                  `Halo, saya menghubungi terkait laporan "${report.name}" (${report.id}) di Campus Lost and Found USU.`,
                )}
                target="_blank"
                rel="noreferrer"
                className="btn btn--primary btn--block"
              >
                <MessageCircle size={18} /> Hubungi via WhatsApp
              </a>
              <p className="contact-modal__log">
                <Info size={14} /> Akses kontak tercatat pada {formatDateTime(new Date().toISOString())}.
              </p>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={claimOpen}
        onClose={closeClaim}
        title={claimDone ? 'Klaim berhasil diajukan' : 'Ajukan klaim barang'}
        subtitle={
          claimDone
            ? 'Tim admin akan memverifikasi bukti kepemilikanmu.'
            : 'Isi data dengan benar. Klaim palsu dapat dikenakan sanksi.'
        }
        icon={claimDone ? CheckCircle2 : HandHeart}
        tone={claimDone ? 'success' : 'default'}
        footer={
          claimDone ? (
            <button type="button" className="btn btn--primary" onClick={closeClaim}>
              Selesai
            </button>
          ) : (
            <>
              <button type="button" className="btn btn--outline" onClick={closeClaim}>
                Batal
              </button>
              <button type="submit" form="claim-form" className="btn btn--primary">
                <HandHeart size={17} /> Kirim Klaim
              </button>
            </>
          )
        }
      >
        {claimDone ? (
          <div className="success-inline">
            <span className="success-inline__icon">
              <CheckCircle2 size={34} />
            </span>
            <h4>Klaim untuk “{report.name}” terkirim</h4>
            <p>
              Status laporan kini <strong>Dalam Proses Klaim</strong>. Admin akan
              menghubungimu melalui WhatsApp setelah bukti kepemilikan diverifikasi.
            </p>
            <div className="success-inline__box">
              <span>Nomor klaim</span>
              <strong>{report.claims?.[report.claims.length - 1]?.id ?? 'CLM-DEMO'}</strong>
            </div>
          </div>
        ) : (
          <form id="claim-form" className="form-stack" onSubmit={handleClaimSubmit} noValidate>
            <div className="form-grid">
              <label className={`field ${claimErrors.name ? 'has-error' : ''}`}>
                <span className="field__label">Nama lengkap *</span>
                <div className="input-icon">
                  <User size={17} />
                  <input
                    name="name"
                    className="input"
                    value={claimForm.name}
                    onChange={handleClaimChange}
                    placeholder="Nama sesuai KTM"
                  />
                </div>
                {claimErrors.name && <span className="field__error">{claimErrors.name}</span>}
              </label>
              <label className={`field ${claimErrors.nim ? 'has-error' : ''}`}>
                <span className="field__label">NIM *</span>
                <input
                  name="nim"
                  className="input"
                  inputMode="numeric"
                  value={claimForm.nim}
                  onChange={handleClaimChange}
                  placeholder="Contoh: 221402045"
                />
                {claimErrors.nim && <span className="field__error">{claimErrors.nim}</span>}
              </label>
            </div>

            <label className={`field ${claimErrors.phone ? 'has-error' : ''}`}>
              <span className="field__label">Nomor WhatsApp *</span>
              <div className="input-icon">
                <Phone size={17} />
                <input
                  name="phone"
                  className="input"
                  inputMode="tel"
                  value={claimForm.phone}
                  onChange={handleClaimChange}
                  placeholder="0812xxxxxxx"
                />
              </div>
              {claimErrors.phone && <span className="field__error">{claimErrors.phone}</span>}
            </label>

            <label className={`field ${claimErrors.proof ? 'has-error' : ''}`}>
              <span className="field__label">Bukti kepemilikan *</span>
              <textarea
                name="proof"
                className="textarea"
                rows={4}
                value={claimForm.proof}
                onChange={handleClaimChange}
                placeholder="Jelaskan ciri khusus barang, isi dompet, goresan, atau bukti lain yang hanya diketahui pemilik…"
              />
              <span className="field__hint">
                {claimForm.proof.trim().length}/20 karakter minimum · Jangan unggah data sensitif.
              </span>
              {claimErrors.proof && <span className="field__error">{claimErrors.proof}</span>}
            </label>

            <p className="form-note">
              <ShieldCheck size={15} /> Data klaim hanya dapat dilihat oleh admin dan pelapor.
            </p>
          </form>
        )}
      </Modal>
    </div>
  )
}
