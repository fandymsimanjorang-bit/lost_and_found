import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  LogIn,
  Mail,
  Sparkles,
  UserPlus,
  UserRound,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import ThemeToggle from '../components/ThemeToggle'
import { useApp } from '../context/AppContext'

export default function UserLoginPage() {
  const { loginUser, currentUser } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const redirectTo = location.state?.from || '/'

  useEffect(() => {
    if (currentUser) navigate(redirectTo, { replace: true })
  }, [currentUser, navigate, redirectTo])

  const handleSubmit = (event) => {
    event.preventDefault()
    setError('')
    if (!email.trim() || !password) {
      setError('Email dan password wajib diisi.')
      return
    }
    setLoading(true)
    window.setTimeout(() => {
      const result = loginUser(email, password)
      setLoading(false)
      if (!result.ok) {
        setError(result.error)
        return
      }
      navigate(redirectTo, { replace: true })
    }, 450)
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
              <Sparkles size={14} /> Portal pengguna
            </span>
            <h1>Masuk, laporkan, temukan kembali.</h1>
            <p>
              Dengan akun pengguna, data laporanmu terisi lebih cepat dan kamu bisa
              memantau status barang hilang atau temuanmu.
            </p>
            <ul className="auth-brand__list">
              <li>
                <CheckCircle2 size={17} /> Laporan terhubung ke akunmu
              </li>
              <li>
                <CheckCircle2 size={17} /> Kontakmu tetap terlindungi dari publik
              </li>
              <li>
                <CheckCircle2 size={17} /> Admin yang menghubungkan kedua pihak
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
            <UserRound size={24} />
          </span>
          <h2>Masuk sebagai Pengguna</h2>
          <p className="auth-card__sub">
            Masuk dengan akun yang sudah kamu buat. Login admin terpisah di alamat
            /admin.
          </p>

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <label className="field">
              <span className="field__label">Email</span>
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
                  placeholder="nama@students.usu.ac.id"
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
                  <LogIn size={18} /> Masuk
                </>
              )}
            </button>
          </form>

          <div className="user-auth__divider">
            <span>Belum punya akun?</span>
          </div>

          <Link to="/register" className="btn btn--outline btn--block btn--lg">
            <UserPlus size={18} /> Buat Akun
          </Link>
        </div>
      </section>
    </div>
  )
}
