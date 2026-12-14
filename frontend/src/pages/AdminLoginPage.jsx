import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  LogIn,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import ThemeToggle from '../components/ThemeToggle'
import { useApp } from '../context/AppContext'
import { DEMO_ADMIN } from '../data/mockData'

export default function AdminLoginPage() {
  const { login, isAdmin } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const redirectTo = location.state?.from || '/admin'

  useEffect(() => {
    if (isAdmin) navigate('/admin', { replace: true })
  }, [isAdmin, navigate])

  const handleSubmit = (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    window.setTimeout(() => {
      const valid = login(email, password)
      setLoading(false)
      if (!valid) {
        setError('Email atau password admin salah. Gunakan kredensial demo di bawah.')
        return
      }
      navigate(redirectTo, { replace: true })
    }, 550)
  }

  const fillDemo = () => {
    setEmail(DEMO_ADMIN.email)
    setPassword(DEMO_ADMIN.password)
    setError('')
  }

  return (
    <div className="auth-shell">
      <ThemeToggle className="auth-theme-toggle" />
      <section className="auth-brand">
        <span className="auth-brand__glow auth-brand__glow--1" aria-hidden="true" />
        <span className="auth-brand__glow auth-brand__glow--2" aria-hidden="true" />
        <div className="auth-brand__inner">
          <Logo light />
          <div className="auth-brand__copy">
            <span className="eyebrow eyebrow--light">
              <Sparkles size={14} /> Portal pengelola
            </span>
            <h1>Jaga kepercayaan, kembalikan barang berharga.</h1>
            <p>
              Dashboard admin Campus Lost and Found membantu memverifikasi laporan,
              mengelola klaim, dan memastikan setiap barang sampai ke pemilik yang tepat.
            </p>
            <ul className="auth-brand__list">
              <li>
                <CheckCircle2 size={17} /> Verifikasi laporan dalam satu tempat
              </li>
              <li>
                <CheckCircle2 size={17} /> Pantau klaim dan status barang
              </li>
              <li>
                <CheckCircle2 size={17} /> Kelola data dengan aman
              </li>
            </ul>
          </div>

          <div className="auth-brand__stats">
            <div>
              <strong>24 jam</strong>
              <span>Target verifikasi</span>
            </div>
            <div>
              <strong>100%</strong>
              <span>Kontak terlindungi</span>
            </div>
            <div>
              <strong>1</strong>
              <span>Platform terpusat</span>
            </div>
          </div>

          <Link to="/" className="auth-brand__back">
            <ArrowLeft size={15} /> Kembali ke situs utama
          </Link>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <span className="auth-card__icon">
            <ShieldCheck size={24} />
          </span>
          <h2>Masuk sebagai Admin</h2>
          <p className="auth-card__sub">
            Halaman ini khusus pengelola Lost &amp; Found. Autentikasi nyata akan
            diimplementasikan pada tahap backend.
          </p>

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <label className="field">
              <span className="field__label">Email admin</span>
              <div className="input-icon">
                <Mail size={17} />
                <input
                  type="email"
                  className="input"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setError('')
                  }}
                  placeholder="admin@usu.ac.id"
                  autoComplete="username"
                />
              </div>
            </label>

            <label className="field">
              <span className="field__label">Password</span>
              <div className="input-icon input-icon--action">
                <LockKeyhole size={17} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setError('')
                  }}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="input-icon__btn"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>

            {error && <div className="form-error">{error}</div>}

            <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner" /> Memeriksa…
                </>
              ) : (
                <>
                  <LogIn size={18} /> Masuk Dashboard
                </>
              )}
            </button>
          </form>

          <div className="demo-credentials">
            <div className="demo-credentials__head">
              <span>
                <KeyRound size={15} /> Kredensial demo
              </span>
              <button type="button" className="text-btn" onClick={fillDemo}>
                Isi otomatis
              </button>
            </div>
            <code>Email: {DEMO_ADMIN.email}</code>
            <code>Password: {DEMO_ADMIN.password}</code>
          </div>

          <p className="auth-card__foot">
            <LockKeyhole size={13} /> Prototype tidak menyimpan password dalam bentuk
            teks biasa. Pada backend, password akan di-hash dengan bcrypt.
          </p>
        </div>
      </section>
    </div>
  )
}
