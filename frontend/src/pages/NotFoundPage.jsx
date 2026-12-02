import { ArrowLeft, Compass, Home, Search } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="page notfound">
      <div className="container notfound__inner">
        <span className="notfound__code">404</span>
        <span className="notfound__icon">
          <Compass size={36} />
        </span>
        <h1>Halaman tidak ditemukan</h1>
        <p>
          Sepertinya kamu tersesat. Halaman yang dicari mungkin sudah dipindahkan atau
          tautannya tidak valid.
        </p>
        <div className="notfound__actions">
          <Link to="/" className="btn btn--primary">
            <Home size={17} /> Kembali ke beranda
          </Link>
          <Link to="/barang" className="btn btn--outline">
            <Search size={17} /> Cari barang
          </Link>
        </div>
        <Link to="/barang" className="notfound__hint">
          <ArrowLeft size={14} /> Lihat daftar laporan terbaru
        </Link>
      </div>
    </div>
  )
}
