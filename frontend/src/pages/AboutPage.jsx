import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileSearch,
  HandHeart,
  HeartHandshake,
  LockKeyhole,
  MapPin,
  PackageCheck,
  PackageSearch,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { STATUS, STATUS_META } from '../data/mockData'
import { isPublicStatus } from '../utils/helpers'

const VALUES = [
  {
    icon: HeartHandshake,
    title: 'Saling membantu',
    text: 'Menghubungkan mahasiswa yang kehilangan dengan yang menemukan dalam satu komunitas kampus.',
  },
  {
    icon: ShieldCheck,
    title: 'Terverifikasi',
    text: 'Setiap laporan diperiksa admin sebelum tayang, sehingga informasi lebih tepercaya dan minim hoaks.',
  },
  {
    icon: LockKeyhole,
    title: 'Privasi terjaga',
    text: 'Nomor telepon dan email pelapor tidak pernah ditampilkan terbuka di halaman publik.',
  },
]

const STUDENT_FLOW = [
  'Buka aplikasi dan pilih menu Barang Hilang atau Barang Ditemukan.',
  'Cari barang menggunakan kata kunci, kategori, dan lokasi.',
  'Buka halaman detail barang yang relevan.',
  'Ajukan klaim atau hubungi pelapor melalui mekanisme aman.',
  'Admin memverifikasi klaim dan mencocokkan bukti kepemilikan.',
  'Barang diserahkan, status berubah menjadi Barang Dikembalikan.',
]

const REPORT_FLOW = [
  'Buka formulir laporan dan pilih jenis laporan.',
  'Isi detail barang, lokasi, tanggal, dan deskripsi.',
  'Unggah foto barang (opsional, maksimal 2 MB).',
  'Lengkapi informasi kontak yang dilindungi.',
  'Kirim laporan dan tunggu verifikasi admin.',
  'Laporan valid dipublikasikan dan dapat ditemukan pengguna lain.',
]

const FAQS = [
  {
    q: 'Apakah data kontak saya terlihat oleh semua orang?',
    a: 'Tidak. Nomor telepon dan email tidak ditampilkan di halaman publik. Pengguna lain harus menekan tombol hubungi, dan akses tersebut tercatat. Admin tetap dapat melihat kontak untuk keperluan verifikasi.',
  },
  {
    q: 'Berapa lama laporan saya diverifikasi?',
    a: 'Target verifikasi adalah 1×24 jam kerja. Selama menunggu, laporan belum muncul di halaman pencarian publik, tetapi kamu tetap dapat membuka halaman detailnya melalui tautan yang diberikan setelah pengiriman.',
  },
  {
    q: 'Bagaimana cara membuktikan barang itu milik saya?',
    a: 'Saat mengajukan klaim, jelaskan ciri khusus yang hanya diketahui pemilik, seperti isi dompet, goresan, nomor seri, atau stiker tertentu. Admin akan mencocokkannya dengan informasi pelapor.',
  },
  {
    q: 'Apakah aplikasi ini sudah terhubung ke database?',
    a: 'Belum. Versi ini adalah prototype tahap pertama dengan data dummy yang disimpan di localStorage browser. Backend Express.js dan PostgreSQL akan dibuat pada tahap berikutnya.',
  },
  {
    q: 'Apa yang terjadi jika laporan saya ditolak?',
    a: 'Admin akan mencantumkan alasan penolakan. Kamu dapat membuat laporan baru dengan deskripsi dan ciri barang yang lebih lengkap agar dapat diverifikasi.',
  },
]

export default function AboutPage() {
  const { reports } = useApp()
  const publicReports = reports.filter((report) => isPublicStatus(report.status))
  const returned = publicReports.filter((report) => report.status === STATUS.RETURNED).length

  return (
    <div className="page page--about">
      <section className="about-hero">
        <div className="container about-hero__inner">
          <div className="about-hero__copy">
            <span className="eyebrow">
              <Sparkles size={14} /> Tentang aplikasi
            </span>
            <h1>Satu platform, banyak barang yang kembali ke pemiliknya.</h1>
            <p>
              Campus Lost and Found adalah sistem informasi kehilangan dan penemuan barang
              di lingkungan Universitas Sumatera Utara. Kami mempertemukan mahasiswa,
              dosen, dan staf kampus dalam satu ruang yang aman dan terpercaya.
            </p>
            <div className="about-hero__actions">
              <Link to="/barang" className="btn btn--primary">
                <Search size={18} /> Cari barang sekarang
              </Link>
              <Link to="/lapor" className="btn btn--outline">
                <PackageSearch size={18} /> Buat laporan
              </Link>
            </div>
          </div>

          <div className="about-hero__visual">
            <div className="about-quote">
              <span className="about-quote__icon">
                <MapPin size={22} />
              </span>
              <h3>Kampus USU, satu komunitas</h3>
              <p>
                Barang yang hilang di perpustakaan, kantin, atau fakultas bisa ditemukan
                oleh siapa saja di kampus — asalkan informasinya terpusat.
              </p>
              <div className="about-quote__stats">
                <div>
                  <strong>{publicReports.length}</strong>
                  <span>Laporan aktif</span>
                </div>
                <div>
                  <strong>{returned}</strong>
                  <span>Sudah kembali</span>
                </div>
                <div>
                  <strong>1×24</strong>
                  <span>Jam verifikasi</span>
                </div>
              </div>
            </div>
            <div className="about-float about-float--top">
              <ShieldCheck size={17} /> Diverifikasi admin
            </div>
            <div className="about-float about-float--bottom">
              <LockKeyhole size={17} /> Kontak terlindungi
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head section-head--center">
            <div>
              <span className="eyebrow">Nilai kami</span>
              <h2>Dibangun untuk kepercayaan kampus</h2>
              <p>Tiga prinsip yang menjadi dasar setiap fitur di aplikasi ini.</p>
            </div>
          </div>
          <div className="value-grid">
            {VALUES.map((value) => {
              const Icon = value.icon
              return (
                <article className="value-card" key={value.title}>
                  <span className="value-card__icon">
                    <Icon size={23} />
                  </span>
                  <h3>{value.title}</h3>
                  <p>{value.text}</p>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section className="section section--soft">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Alur sistem</span>
              <h2>Bagaimana aplikasi bekerja</h2>
              <p>Dua alur utama yang menghubungkan mahasiswa dan admin kampus.</p>
            </div>
          </div>

          <div className="flow-grid">
            <article className="flow-card">
              <div className="flow-card__head">
                <span className="flow-card__icon flow-card__icon--green">
                  <Users size={22} />
                </span>
                <div>
                  <h3>Alur mahasiswa</h3>
                  <p>Mencari, mengklaim, dan mengambil barang.</p>
                </div>
              </div>
              <ol className="flow-list">
                {STUDENT_FLOW.map((step, index) => (
                  <li key={step}>
                    <span>{index + 1}</span>
                    <p>{step}</p>
                  </li>
                ))}
              </ol>
            </article>

            <article className="flow-card">
              <div className="flow-card__head">
                <span className="flow-card__icon flow-card__icon--gold">
                  <ClipboardCheck size={22} />
                </span>
                <div>
                  <h3>Alur pelaporan</h3>
                  <p>Membuat laporan hingga dipublikasikan.</p>
                </div>
              </div>
              <ol className="flow-list">
                {REPORT_FLOW.map((step, index) => (
                  <li key={step}>
                    <span>{index + 1}</span>
                    <p>{step}</p>
                  </li>
                ))}
              </ol>
            </article>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head section-head--center">
            <div>
              <span className="eyebrow">Siklus status</span>
              <h2>Perjalanan sebuah laporan</h2>
              <p>Setiap laporan melewati status yang jelas dan dapat dipantau.</p>
            </div>
          </div>
          <div className="status-flow">
            {[
              { status: STATUS.PENDING, icon: Clock3 },
              { status: STATUS.VERIFIED, icon: BadgeCheck },
              { status: STATUS.CLAIMING, icon: HandHeart },
              { status: STATUS.RETURNED, icon: CheckCircle2 },
            ].map((item, index) => {
              const Icon = item.icon
              const meta = STATUS_META[item.status]
              return (
                <div className="status-flow__item" key={item.status}>
                  <span className={`status-flow__icon badge--${meta.tone}`}>
                    <Icon size={20} />
                  </span>
                  <div>
                    <strong>{meta.label}</strong>
                    <p>{meta.description}</p>
                  </div>
                  {index < 3 && <ArrowRight size={18} className="status-flow__arrow" />}
                </div>
              )
            })}
          </div>
          <p className="status-flow__note">
            <FileSearch size={15} /> Laporan yang tidak memenuhi kriteria akan berstatus{' '}
            <strong>{STATUS_META[STATUS.REJECTED].label}</strong> beserta alasan penolakannya.
          </p>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="privacy-band">
            <div className="privacy-band__icon">
              <ShieldCheck size={30} />
            </div>
            <div>
              <span className="eyebrow eyebrow--light">Keamanan &amp; privasi</span>
              <h2>Data kamu bukan barang publik.</h2>
              <p>
                Nomor telepon tidak pernah ditampilkan terbuka. Kontak hanya dapat diakses
                melalui mekanisme yang tercatat, dan admin memiliki kewenangan penuh untuk
                memverifikasi laporan serta klaim.
              </p>
            </div>
            <ul className="privacy-band__list">
              <li>
                <CheckCircle2 size={16} /> Validasi frontend &amp; backend
              </li>
              <li>
                <CheckCircle2 size={16} /> Password di-hash pada tahap backend
              </li>
              <li>
                <CheckCircle2 size={16} /> Autentikasi halaman admin
              </li>
              <li>
                <CheckCircle2 size={16} /> Kontak pelapor tidak ditampilkan publik
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container faq-layout">
          <div className="faq-copy">
            <span className="eyebrow">FAQ</span>
            <h2>Pertanyaan yang sering diajukan</h2>
            <p>
              Belum menemukan jawaban? Hubungi pengelola Lost &amp; Found melalui email
              kampus.
            </p>
            <a href="mailto:lostfound@usu.ac.id" className="btn btn--outline btn--sm">
              lostfound@usu.ac.id
            </a>
          </div>
          <div className="faq-list">
            {FAQS.map((faq) => (
              <details className="faq-item" key={faq.q}>
                <summary>
                  {faq.q}
                  <span className="faq-item__plus" aria-hidden="true" />
                </summary>
                <p>{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="cta-band cta-band--simple">
            <div className="cta-band__copy">
              <span className="eyebrow eyebrow--light">
                <PackageCheck size={14} /> Siap membantu
              </span>
              <h2>Kehilangan atau menemukan barang?</h2>
              <p>Buat laporan sekarang dan bantu civitas USU saling menemukan.</p>
            </div>
            <div className="cta-band__actions">
              <Link to="/lapor?tipe=hilang" className="btn btn--gold btn--lg">
                Laporkan Barang Hilang
              </Link>
              <Link to="/lapor?tipe=ditemukan" className="btn btn--ghost-light btn--lg">
                Laporkan Barang Ditemukan
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
