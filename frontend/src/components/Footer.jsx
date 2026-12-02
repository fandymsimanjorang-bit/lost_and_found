import { Mail, MapPin, Phone, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import Logo from './Logo'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <Logo light />
          <p>
            Platform terpusat untuk melaporkan dan menemukan barang hilang di lingkungan
            Universitas Sumatera Utara. Dibuat untuk mempermudah civitas akademika.
          </p>
          <span className="footer__badge">
            <ShieldCheck size={15} /> Prototype UAS · Data demo
          </span>
        </div>

        <div className="footer__col">
          <h4>Navigasi</h4>
          <Link to="/">Beranda</Link>
          <Link to="/barang?tipe=hilang">Barang Hilang</Link>
          <Link to="/barang?tipe=ditemukan">Barang Ditemukan</Link>
          <Link to="/tentang">Tentang Aplikasi</Link>
        </div>

        <div className="footer__col">
          <h4>Layanan</h4>
          <Link to="/lapor?tipe=hilang">Laporkan Kehilangan</Link>
          <Link to="/lapor?tipe=ditemukan">Laporkan Penemuan</Link>
          <Link to="/barang">Cari Barang</Link>
          <Link to="/admin/login">Portal Admin</Link>
        </div>

        <div className="footer__col footer__col--contact">
          <h4>Kontak</h4>
          <p>
            <MapPin size={16} /> Kampus USU, Medan
          </p>
          <p>
            <Mail size={16} /> lostfound@usu.ac.id
          </p>
          <p>
            <Phone size={16} /> (061) 8211 234
          </p>
        </div>
      </div>

      <div className="container footer__bottom">
        <span>© {new Date().getFullYear()} Campus Lost and Found — Universitas Sumatera Utara.</span>
        <span>Dibuat untuk keperluan pembelajaran.</span>
      </div>
    </footer>
  )
}
