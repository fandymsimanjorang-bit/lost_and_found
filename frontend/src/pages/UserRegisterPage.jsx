import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  BadgeCheck,
  Eye,
  EyeOff,
  IdCard,
  LockKeyhole,
  CheckCircle2,
  LogIn,
  Sparkles,
  Mail,
  MessageCircle,
  UserPlus,
  UserRound,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import ThemeToggle from '../components/ThemeToggle'
import { useApp } from '../context/AppContext'

const initialForm = {
  name: '',
  nim: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
}

export default function UserRegisterPage() {
  const { registerUser, currentUser } = useApp()
  const navigate = useNavigate()
  const [form, setForm] = useState(initialForm)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (currentUser) navigate('/', { replace: true })
  }, [currentUser, navigate])

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }))
    setError('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setError('')

    if (!form.name.trim() || !form.nim.trim() || !form.email.trim() || !form.phone.trim()) {
      setError('Nama, NIM, email, dan nomor WhatsApp wajib diisi.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      setError('Format email tidak valid.')
      return
    }
    if (form.password.length < 6) {
      setError('Password minimal 6 karakter.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('Konfirmasi password tidak sama.')
      return
    }

    setLoading(true)
    window.setTimeout(() => {
      const result = registerUser(form)
      setLoading(false)
      if (!result.ok) {
        setError(result.error)
        return
      }
      navigate('/', { replace: true })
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
            <h1>Buat akun, biar laporanmu lebih cepat.</h1>
            <p>
              Sekali daftar, nama, NIM, email, dan WhatsApp-mu tersimpan untuk
              laporan berikutnya. Kontakmu tidak pernah tampil ke publik.
            </p>
            <ul className="auth-brand__list">
              <li>
                <CheckCircle2 size={17} /> Gratis untuk civitas USU
              </li>
              <li>
                <CheckCircle2 size={17} /> Kontak hanya dilihat admin
              </li>
              <li>
                <CheckCircle2 size={17} /> Pantau status laporanmu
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
            <UserPlus size={24} />
          </span>
          <h2>Buat Akun Pengguna</h2>
          <p className="auth-card__sub">
            Isi data di bawah ini, akunmu langsung aktif dan kamu otomatis masuk.
          </p>

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <label className="field">
              <span className="field__label">Nama lengkap</span>
              <div className="input-icon">
                <UserRound size={17} />
                <input
                  type="text"
                  className="input"
                  value={form.name}
                  onChange={update('name')}
                  placeholder="Nama sesuai KTM"
                  autoComplete="name"
                />
              </div>
            </label>

            <label className="field">
              <span className="field__label">NIM</span>
              <div className="input-icon">
                <IdCard size={17} />
                <input
                  type="text"
                  className="input"
                  value={form.nim}
                  onChange={update('nim')}
                  placeholder="251401022"
                  autoComplete="off"
                />
              </div>
            </label>

            <label className="field">
              <span className="field__label">Email</span>
              <div className="input-icon">
                <Mail size={17} />
                <input
                  type="email"
                  className="input"
                  value={form.email}
                  onChange={update('email')}
                  placeholder="nama@students.usu.ac.id"
                  autoComplete="email"
                />
              </div>
            </label>

            <label className="field">
              <span className="field__label">Nomor WhatsApp</span>
              <div className="input-icon">
                <MessageCircle size={17} />
                <input
                  type="tel"
                  className="input"
                  value={form.phone}
                  onChange={update('phone')}
                  placeholder="08xxxxxxxxxx"
                  autoComplete="tel"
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
                  value={form.password}
                  onChange={update('password')}
                  placeholder="Minimal 6 karakter"
                  autoComplete="new-password"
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

            <label className="field">
              <span className="field__label">Konfirmasi password</span>
              <div className="input-icon">
                <BadgeCheck size={17} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  value={form.confirmPassword}
                  onChange={update('confirmPassword')}
                  placeholder="Ulangi password"
                  autoComplete="new-password"
                />
              </div>
            </label>

            {error && <div className="form-error">{error}</div>}

            <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner" /> Membuat akun…
                </>
              ) : (
                <>
                  <UserPlus size={18} /> Daftar dan Masuk
                </>
              )}
            </button>
          </form>

          <div className="user-auth__divider">
            <span>Sudah punya akun?</span>
          </div>

          <Link to="/login" className="btn btn--outline btn--block btn--lg">
            <LogIn size={18} /> Masuk
          </Link>
        </div>
      </section>
    </div>
  )
}
