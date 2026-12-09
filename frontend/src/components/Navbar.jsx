import { useEffect, useState } from 'react'
import { Menu, Moon, Plus, Sun, X, LayoutDashboard } from 'lucide-react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import Logo from './Logo'
import NotificationBell from './NotificationBell'

const LINKS = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/barang?tipe=hilang', label: 'Barang Hilang', match: 'hilang' },
  { to: '/barang?tipe=ditemukan', label: 'Barang Ditemukan', match: 'ditemukan' },
  { to: '/tentang', label: 'Tentang' },
]

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  }

  const { isAdmin } = useApp()
  const location = useLocation()

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  const isActive = (link) => {
    if (link.match) {
      return location.pathname === '/barang' && new URLSearchParams(location.search).get('tipe') === link.match
    }
    return undefined
  }

  return (
    <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
      <div className="container navbar__inner">
        <Logo />

        <nav className="navbar__nav" aria-label="Navigasi utama">
          {LINKS.map((link) => (
            <NavLink
              key={link.label}
              to={link.to}
              end={link.end}
              className={({ isActive: active }) =>
                `nav-link ${active || isActive(link) ? 'is-active' : ''}`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="navbar__actions">
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Mode terang' : 'Mode gelap'}
            title={theme === 'dark' ? 'Mode terang' : 'Mode gelap'}
          >
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <NotificationBell />
          {isAdmin && (
            <Link to="/admin" className="icon-btn navbar__admin" title="Dashboard Admin" aria-label="Dashboard Admin">
              <LayoutDashboard size={20} />
            </Link>
          )}
          <Link to="/lapor" className="btn btn--primary btn--sm navbar__cta">
            <Plus size={17} /> Buat Laporan
          </Link>
          <button
            type="button"
            className="icon-btn navbar__toggle"
            onClick={() => setMobileOpen((value) => !value)}
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mobile-nav">
          <nav className="mobile-nav__links" aria-label="Navigasi mobile">
            {LINKS.map((link) => (
              <NavLink
                key={link.label}
                to={link.to}
                end={link.end}
                className={({ isActive: active }) => `mobile-nav__link ${active ? 'is-active' : ''}`}
              >
                {link.label}
              </NavLink>
            ))}
            {isAdmin && (
              <Link to="/admin" className="mobile-nav__link">
                Dashboard Admin
              </Link>
            )}
          </nav>
          <div className="mobile-nav__actions">
            <Link to="/lapor?tipe=hilang" className="btn btn--outline">
              Laporkan Barang Hilang
            </Link>
            <Link to="/lapor?tipe=ditemukan" className="btn btn--primary">
              Laporkan Barang Ditemukan
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}