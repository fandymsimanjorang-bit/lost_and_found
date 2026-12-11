import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import Footer from './Footer'
import Navbar from './Navbar'

const scrollButtonStyle = {
  position: 'fixed',
  right: '20px',
  bottom: '20px',
  zIndex: 999,
  width: '44px',
  height: '44px',
  borderRadius: '50%',
  border: 'none',
  background: '#087f5b',
  color: '#fff',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  boxShadow: '0 6px 18px rgba(0, 0, 0, 0.25)',
}

export default function Layout() {
  const location = useLocation()
  const { isAdmin } = useApp()
  const [isNearBottom, setIsNearBottom] = useState(false)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])

  useEffect(() => {
    const onScroll = () => {
      const maxScroll = document.body.scrollHeight - window.innerHeight
      setIsNearBottom(maxScroll > 0 && window.scrollY > maxScroll / 2)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [location.pathname])

  const handleScrollButton = () => {
    if (isNearBottom) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
    }
  }

  return (
    <div className="app-shell">
      {isAdmin && (
        <div className="admin-mode-bar" role="status">
          <ShieldCheck size={15} />
          <span>Mode Admin aktif — kamu sedang melihat situs sebagai pengguna.</span>
          <Link to="/admin">Buka Dashboard Admin</Link>
        </div>
      )}
      <Navbar />
      <main className="app-main">
        <Outlet />
      </main>
      <Footer />

      <button
        type="button"
        onClick={handleScrollButton}
        style={scrollButtonStyle}
        aria-label={isNearBottom ? 'Scroll ke atas' : 'Scroll ke bawah'}
        title={isNearBottom ? 'Scroll ke atas' : 'Scroll ke bawah'}
      >
        {isNearBottom ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
      </button>
    </div>
  )
}