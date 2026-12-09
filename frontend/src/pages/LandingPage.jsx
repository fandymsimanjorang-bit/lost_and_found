import { useMemo, useState } from 'react'
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  CalendarCheck2,
  CheckCircle2,
  Glasses,
  Handshake,
  IdCard,
  KeyRound,
  MapPin,
  Package,
  PackageCheck,
  PackageSearch,
  Search,
  ShieldCheck,
  Shirt,
  Smartphone,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import ItemCard from '../components/ItemCard'
import ItemPhoto from '../components/ItemPhoto'
import { StatusBadge, TypeBadge } from '../components/Badges'
import EmptyState from '../components/EmptyState'
import { useApp } from '../context/AppContext'
import { STATUS } from '../data/mockData'
import { isPublicStatus, sortByNewest } from '../utils/helpers'

const CATEGORY_ICONS = {
  Elektronik: Smartphone,
  'Dompet & Tas': Wallet,
  Kunci: KeyRound,
  Dokumen: IdCard,
  Pakaian: Shirt,
  Aksesori: Glasses,
  Lainnya: Package,
}

const STEPS = [
  {
    icon: PackageSearch,
    title: 'Laporkan barang',
    text: 'Isi formulir kehilangan atau penemuan, lengkapi ciri barang, lokasi, dan foto pendukung.',
  },
  {
    icon: ShieldCheck,
    title: 'Admin memverifikasi',
    text: 'Tim admin memeriksa validitas laporan sebelum dipublikasikan agar informasi tetap tepercaya.',
  },
  {
    icon: Handshake,
    title: 'Klaim & serahkan',
    text: 'Ajukan klaim dengan bukti kepemilikan. Setelah cocok, barang diserahkan dan status diperbarui.',
  },
]

export default function LandingPage() {
  const { reports, notifications } = useApp()
  const [tab, setTab] = useState('semua')
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  const publicReports = useMemo(
    () => reports.filter((report) => isPublicStatus(report.status)).sort(sortByNewest),
    [reports],
  )

  const stats = useMemo(() => {
    const hilang = publicReports.filter((item) => item.type === 'hilang').length
    const ditemukan = publicReports.filter((item) => item.type === 'ditemukan').length
    const kembali = publicReports.filter((item) => item.status === STATUS.RETURNED).length
    return [
      { icon: PackageSearch, value: publicReports.length, label: 'Total laporan aktif', tone: 'green' },
      { icon: PackageSearch, value: hilang, label: 'Barang hilang', tone: 'rose' },
      { icon: PackageCheck, value: ditemukan, label: 'Barang ditemukan', tone: 'blue' },
      { icon: Handshake, value: kembali, label: 'Sudah dikembalikan', tone: 'gold' },
    ]
  }, [publicReports])

  const featured = useMemo(() => {
    const filtered = publicReports.filter((item) => tab === 'semua' || item.type === tab)
    return filtered.slice(0, 6)
  }, [publicReports, tab])

  const heroItem = publicReports[0]
  const unread = notifications.filter((item) => !item.read).length

  const handleSearch = (event) => {
    event.preventDefault()
    navigate(`/barang${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`)
  }

  return (
    <div className="landing">
      <section className="hero">
        <span className="hero__glow hero__glow--1" aria-hidden="true" />
        <span className="hero__glow hero__glow--2" aria-hidden="true" />
        <div className="container hero__inner">
          <div className="hero__copy">
            <span className="eyebrow">
              <Sparkles size={14} /> Platform Lost &amp; Found civitas USU
            </span>
            <h1>
              Temukan Kembali
              <span className="hero__accent">Barang Berhargamu</span>
            </h1>
            <p className="hero__lead">
              Satu tempat untuk melaporkan barang hilang dan barang ditemukan di lingkungan
              Universitas Sumatera Utara. Cepat, terverifikasi, dan aman.
            </p>

            <form className="hero__search" onSubmit={handleSearch} role="search">
              <Search size={20} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari nama barang, mis. dompet, iPhone, kunci…"
                aria-label="Cari barang"
              />
              <button type="submit" className="btn btn--primary">
                Cari Barang
              </button>
            </form>

            <div className="hero__actions">
              <Link to="/lapor?tipe=hilang" className="btn btn--primary btn--lg">
                <PackageSearch size={19} /> Laporkan Barang Hilang
              </Link>
              <Link to="/lapor?tipe=ditemukan" className="btn btn--outline btn--lg">
                <PackageCheck size={19} /> Laporkan Barang Ditemukan
              </Link>
            </div>

            <ul className="hero__trust">
              <li>
                <CheckCircle2 size={16} /> Gratis untuk mahasiswa
              </li>
              <li>
                <CheckCircle2 size={16} /> Diverifikasi admin
              </li>
              <li>
                <CheckCircle2 size={16} /> Kontak terjaga
              </li>
            </ul>
          </div>

          <div className="hero__visual" aria-hidden="true">
            <span className="hero__ring hero__ring--1" />
            <span className="hero__ring hero__ring--2" />
            {heroItem && (
              <div className="hero__main-card">
                <div className="hero__main-top">
                  <span>Laporan terbaru</span>
                  <span className="hero__live">
                    <span className="hero__live-dot" /> Live
                  </span>
                </div>
                <ItemPhoto report={heroItem} variant="hero" />
                <div className="hero__main-body">
                  <div className="hero__main-pills">
                    <TypeBadge type={heroItem.type} />
                    <StatusBadge status={heroItem.status} short />
                  </div>
                  <h3>{heroItem.name}</h3>
                  <p>
                    <MapPin size={14} /> {heroItem.location}
                  </p>
                </div>
              </div>
            )}

            <div className="hero__float hero__float--verify">
              <span className="hero__float-icon hero__float-icon--green">
                <ShieldCheck size={19} />
              </span>
              <div>
                <strong>Terverifikasi</strong>
                <small>Diperiksa admin kampus</small>
              </div>
            </div>

            <div className="hero__float hero__float--notif">
              <span className="hero__float-icon hero__float-icon--gold">
                <BellRing size={19} />
              </span>
              <div>
                <strong>{unread > 0 ? `${unread} notifikasi baru` : 'Notifikasi aktif'}</strong>
                <small>Status laporan real-time</small>
              </div>
            </div>

            <div className="hero__mini">
              <span className="hero__mini-icon">
                <Handshake size={18} />
              </span>
              <div>
                <strong>Barang kembali</strong>
                <small>Dikembalikan ke pemilik</small>
              </div>
              <BadgeCheck size={18} className="hero__mini-check" />
            </div>
          </div>
        </div>
      </section>

      <div className="container">
        <section className="stats-strip" aria-label="Statistik laporan">
          {stats.map((stat) => {
            const Icon = stat.icon
            return (
              <div className="stat-card" key={stat.label}>
                <span className={`stat-card__icon stat-card__icon--${stat.tone}`}>
                  <Icon size={21} />
                </span>
                <div>
                  <strong>{stat.value}</strong>
                  <span>{stat.label}</span>
                </div>
              </div>
            )
          })}
        </section>
      </div>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Barang terbaru</span>
              <h2>Temukan yang kamu cari</h2>
              <p>Laporan terbaru yang sudah diverifikasi oleh admin dan siap ditelusuri.</p>
            </div>
            <Link to="/barang" className="btn btn--outline btn--sm section-head__link">
              Lihat semua <ArrowRight size={16} />
            </Link>
          </div>

          <div className="tabs" role="tablist" aria-label="Filter tipe barang">
            {[
              { key: 'semua', label: 'Semua' },
              { key: 'hilang', label: 'Barang Hilang' },
              { key: 'ditemukan', label: 'Barang Ditemukan' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={tab === item.key}
                className={`tabs__btn ${tab === item.key ? 'is-active' : ''}`}
                onClick={() => setTab(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {featured.length > 0 ? (
            <div className="item-grid">
              {featured.map((report) => (
                <ItemCard key={report.id} report={report} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="Belum ada barang pada kategori ini"
              description="Coba lihat tipe lainnya atau buat laporan baru."
              action={
                <Link to="/barang" className="btn btn--primary btn--sm">
                  Jelajahi semua barang
                </Link>
              }
            />
          )}
        </div>
      </section>

      <section className="section section--soft">
        <div className="container">
          <div className="section-head section-head--center">
            <div>
              <span className="eyebrow">Kategori</span>
              <h2>Cari berdasarkan jenis barang</h2>
              <p>Pilih kategori untuk mempersempit pencarianmu.</p>
            </div>
          </div>
          <div className="category-grid">
            {Object.entries(CATEGORY_ICONS).map(([category, Icon]) => (
              <Link
                key={category}
                to={`/barang?kategori=${encodeURIComponent(category)}`}
                className="category-card"
              >
                <span className="category-card__icon">
                  <Icon size={22} />
                </span>
                <span>{category}</span>
                <ArrowRight size={15} className="category-card__arrow" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Cara kerja</span>
              <h2>Tiga langkah, barang kembali</h2>
              <p>Alur sederhana yang memudahkan mahasiswa dan admin kampus.</p>
            </div>
          </div>
          <div className="steps-grid">
            {STEPS.map((step, index) => {
              const Icon = step.icon
              return (
                <article className="step-card" key={step.title}>
                  <span className="step-card__number">0{index + 1}</span>
                  <span className="step-card__icon">
                    <Icon size={24} />
                  </span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section className="section section--soft">
  <div className="container">
    <div className="section-head section-head--center">
      <div>
        <span className="eyebrow">Tips laporan</span>
        <h2>Tips agar barang cepat ditemukan</h2>
        <p>Laporan yang jelas membantu admin dan penemu mengenali barangmu.</p>
      </div>
    </div>
    <div className="steps-grid">
      <article className="step-card">
        <span className="step-card__number">01</span>
        <span className="step-card__icon">
          <Search size={24} />
        </span>
        <h3>Tulis ciri khusus</h3>
        <p>Sebutkan warna, merek, goresan, atau tanda lain yang membedakan barangmu.</p>
      </article>
      <article className="step-card">
        <span className="step-card__number">02</span>
        <span className="step-card__icon">
          <MapPin size={24} />
        </span>
        <h3>Sebut lokasi terakhir</h3>
        <p>Tulis tempat dan waktu terakhir barang terlihat, misalnya di perpustakaan atau kantin.</p>
      </article>
      <article className="step-card">
        <span className="step-card__number">03</span>
        <span className="step-card__icon">
          <CheckCircle2 size={24} />
        </span>
        <h3>Pakai foto yang jelas</h3>
        <p>Foto yang terang dan tidak buram membuat barang lebih mudah dikenali.</p>
      </article>
    </div>
  </div>
</section>

      <section className="section section--tight">
        <div className="container">
          <div className="cta-band">
            <div className="cta-band__copy">
              <span className="eyebrow eyebrow--light">
                <Sparkles size={14} /> Mulai sekarang
              </span>
              <h2>Kehilangan sesuatu di kampus?</h2>
              <p>
                Jangan panik. Laporkan dalam satu menit dan biarkan civitas USU membantu
                menemukannya kembali.
              </p>
              <ul className="cta-band__list">
                <li>
                  <CalendarCheck2 size={16} /> Laporan ditinjau maksimal 1×24 jam
                </li>
                <li>
                  <ShieldCheck size={16} /> Kontak pelapor tidak ditampilkan publik
                </li>
              </ul>
            </div>
            <div className="cta-band__actions">
              <Link to="/lapor?tipe=hilang" className="btn btn--gold btn--lg">
                <PackageSearch size={19} /> Buat Laporan Hilang
              </Link>
              <Link to="/lapor?tipe=ditemukan" className="btn btn--ghost-light btn--lg">
                <PackageCheck size={19} /> Buat Laporan Temuan
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
