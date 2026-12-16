import { useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FileCheck2,
  ImagePlus,
  Info,
  LockKeyhole,
  Mail,
  MapPin,
  PackageCheck,
  PackageSearch,
  Phone,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  UploadCloud,
  User,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { StatusBadge } from '../components/Badges'
import { useApp } from '../context/AppContext'
import { CATEGORIES, CUSTOM_LOCATION, LOCATIONS, STATUS } from '../data/mockData'
import { formatDateLong } from '../utils/helpers'

const ICON_BY_CATEGORY = {
  Elektronik: 'phone',
  'Dompet & Tas': 'wallet',
  Kunci: 'key',
  Dokumen: 'idcard',
  Pakaian: 'shirt',
  Aksesori: 'glasses',
  Lainnya: 'cup',
}

const TONE_BY_CATEGORY = {
  Elektronik: 3,
  'Dompet & Tas': 2,
  Kunci: 1,
  Dokumen: 5,
  Pakaian: 4,
  Aksesori: 2,
  Lainnya: 6,
}

const today = new Date().toISOString().slice(0, 10)

const EMPTY_FORM = {
  type: 'hilang',
  name: '',
  category: '',
  location: '',
  customLocation: '',
  date: '',
  description: '',
  photo: '',
  photoName: '',
  contactName: '',
  nim: '',
  phone: '',
  email: '',
}

function validateForm(form) {
  const errors = {}
  if (form.name.trim().length < 3) errors.name = 'Nama barang minimal 3 karakter.'
  if (!form.category) errors.category = 'Pilih kategori barang.'
  if (!form.location) errors.location = 'Pilih lokasi kejadian.'
  else if (form.location === CUSTOM_LOCATION && form.customLocation.trim().length < 3)
    errors.location = 'Tuliskan lokasi kejadian minimal 3 karakter.'
  if (!form.date) errors.date = 'Tanggal kejadian wajib diisi.'
  else if (form.date > today) errors.date = 'Tanggal tidak boleh melebihi hari ini.'
  if (form.description.trim().length < 20)
    errors.description = 'Deskripsi minimal 20 karakter agar barang mudah dikenali.'
  if (form.contactName.trim().length < 3) errors.contactName = 'Nama pelapor minimal 3 karakter.'
  if (form.nim && !/^\d{8,15}$/.test(form.nim.trim()))
    errors.nim = 'NIM harus berupa 8–15 digit angka.'
  if (!/^(\+?62|0)8\d{8,12}$/.test(form.phone.replace(/[\s-]/g, '')))
    errors.phone = 'Masukkan nomor WhatsApp valid, contoh 081234567890.'
  if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim()))
    errors.email = 'Format email tidak valid.'
  return errors
}

export default function ReportPage() {
  const [params] = useSearchParams()
  const { addReport } = useApp()
  const initialType = params.get('tipe') === 'ditemukan' ? 'ditemukan' : 'hilang'
  const [form, setForm] = useState({ ...EMPTY_FORM, type: initialType })
  const [errors, setErrors] = useState({})
  const [dragging, setDragging] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [created, setCreated] = useState(null)
  const formRef = useRef(null)
  const fileRef = useRef(null)

  const isHilang = form.type === 'hilang'

  const completion = useMemo(() => {
    const fields = [
      form.name.trim().length >= 3,
      Boolean(form.category),
      Boolean(form.location),
      form.location !== CUSTOM_LOCATION || form.customLocation.trim().length >= 3,
      Boolean(form.date),
      form.description.trim().length >= 20,
      Boolean(form.photo),
      form.contactName.trim().length >= 3,
      /^(\+?62|0)8\d{8,12}$/.test(form.phone.replace(/[\s-]/g, '')),
    ]
    const filled = fields.filter(Boolean).length
    return Math.round((filled / fields.length) * 100)
  }, [form])

  const update = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    update(name, value)
    if (name === 'customLocation' && value.trim().length >= 3) {
      setErrors((current) => ({ ...current, location: undefined }))
    }
  }

  const handleFile = (file) => {
    if (!file) return
    const allowed = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowed.includes(file.type)) {
      setErrors((current) => ({ ...current, photo: 'Format foto harus JPG, PNG, atau WEBP.' }))
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrors((current) => ({ ...current, photo: 'Ukuran foto maksimal 2 MB.' }))
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = String(reader.result)
      const image = new Image()
      image.onload = () => {
        try {
          const maxSide = 1000
          let { width, height } = image
          if (width > maxSide || height > maxSide) {
            const scale = maxSide / Math.max(width, height)
            width = Math.round(width * scale)
            height = Math.round(height * scale)
          }
          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height
          const context = canvas.getContext('2d')
          context.drawImage(image, 0, 0, width, height)
          const compressed = canvas.toDataURL('image/jpeg', 0.78)
          setForm((current) => ({
            ...current,
            photo: compressed,
            photoName: file.name,
          }))
        } catch {
          setForm((current) => ({
            ...current,
            photo: dataUrl,
            photoName: file.name,
          }))
        }
        setErrors((current) => ({ ...current, photo: undefined }))
      }
      image.onerror = () => {
        setErrors((current) => ({ ...current, photo: 'Foto tidak dapat dibaca. Coba file lain.' }))
      }
      image.src = dataUrl
    }
    reader.readAsDataURL(file)
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setDragging(false)
    handleFile(event.dataTransfer.files?.[0])
  }

  const removePhoto = () => {
    setForm((current) => ({ ...current, photo: '', photoName: '' }))
    if (fileRef.current) fileRef.current.value = ''
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = validateForm(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      const firstError = formRef.current?.querySelector('.has-error')
      firstError?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    setSubmitting(true)
    const startedAt = Date.now()
    const report = await addReport({
      name: form.name.trim(),
      type: form.type,
      category: form.category,
      icon: ICON_BY_CATEGORY[form.category] ?? 'default',
      tone: TONE_BY_CATEGORY[form.category] ?? 1,
      location:
        form.location === CUSTOM_LOCATION ? form.customLocation.trim() : form.location,
      date: form.date,
      description: form.description.trim(),
      photo: form.photo,
      reporter: {
        name: form.contactName.trim(),
        nim: form.nim.trim() || '—',
        faculty: 'Civitas USU',
      },
      contact: {
        phone: form.phone.trim(),
        email: form.email.trim() || '—',
      },
    })
    // Beri jeda singkat agar indikator "mengirim" tidak berkedip.
    const remaining = 650 - (Date.now() - startedAt)
    if (remaining > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, remaining))
    }
    setCreated(report)
    setSubmitting(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const startNew = () => {
    setCreated(null)
    setForm({ ...EMPTY_FORM, type: form.type })
    setErrors({})
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (created) {
    return (
      <div className="page page--report">
        <div className="container report-success-wrap">
          <div className="report-success">
            <span className="report-success__icon">
              <CheckCircle2 size={40} />
            </span>
            <span className="eyebrow">Laporan terkirim</span>
            <h1>Terima kasih, laporanmu sudah kami terima!</h1>
            <p>
              Laporan <strong>{created.name}</strong> sedang menunggu verifikasi admin.
              Setelah disetujui, laporan akan otomatis tampil di halaman pencarian.
            </p>

            <div className="report-success__box">
              <div>
                <span>Nomor laporan</span>
                <strong>{created.id}</strong>
              </div>
              <div>
                <span>Status saat ini</span>
                <StatusBadge status={created.status} />
              </div>
              <div>
                <span>Tanggal laporan</span>
                <strong>{formatDateLong(created.reportedAt)}</strong>
              </div>
            </div>

            <div className="report-success__steps">
              <div>
                <span className="report-success__step-icon">
                  <Clock3 size={18} />
                </span>
                <strong>Menunggu verifikasi</strong>
                <small>Maksimal 1×24 jam kerja</small>
              </div>
              <ChevronRight size={18} className="report-success__chevron" />
              <div>
                <span className="report-success__step-icon">
                  <FileCheck2 size={18} />
                </span>
                <strong>Ditinjau admin</strong>
                <small>Validasi data &amp; foto</small>
              </div>
              <ChevronRight size={18} className="report-success__chevron" />
              <div>
                <span className="report-success__step-icon">
                  <Sparkles size={18} />
                </span>
                <strong>Dipublikasikan</strong>
                <small>Bisa dicari pengguna lain</small>
              </div>
            </div>

            <div className="report-success__actions">
              <Link to={`/barang/${created.id}`} className="btn btn--primary">
                Lihat laporan saya <ArrowRight size={17} />
              </Link>
              <Link to="/" className="btn btn--outline">
                Kembali ke beranda
              </Link>
              <button type="button" className="btn btn--ghost" onClick={startNew}>
                Buat laporan lain
              </button>
            </div>

            <p className="report-success__note">
              <Info size={15} /> Simpan nomor laporan untuk mengecek status. Notifikasi
              perubahan status akan muncul di ikon lonceng.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page page--report">
      <section className="page-hero page-hero--compact">
        <div className="container">
          <Link to="/" className="back-link">
            <ArrowLeft size={15} /> Kembali ke beranda
          </Link>
          <span className="eyebrow">
            <FileCheck2 size={14} /> Formulir laporan
          </span>
          <h1>Laporkan Barang Hilang atau Ditemukan</h1>
          <p>
            Lengkapi data di bawah ini. Semakin detail laporanmu, semakin besar peluang
            barang kembali ke pemiliknya.
          </p>
        </div>
      </section>

      <div className="container report-layout">
        <form className="report-form" ref={formRef} onSubmit={handleSubmit} noValidate>
          <section className="form-card">
            <div className="form-card__head">
              <span className="form-card__step">1</span>
              <div>
                <h2>Jenis laporan</h2>
                <p>Pilih apakah kamu kehilangan atau menemukan barang.</p>
              </div>
            </div>

            <div className="type-options">
              <label className={`type-option ${isHilang ? 'is-selected' : ''}`}>
                <input
                  type="radio"
                  name="type"
                  value="hilang"
                  checked={isHilang}
                  onChange={() => update('type', 'hilang')}
                />
                <span className="type-option__icon type-option__icon--rose">
                  <PackageSearch size={24} />
                </span>
                <span className="type-option__body">
                  <strong>Barang Hilang</strong>
                  <small>Saya kehilangan barang dan ingin melaporkannya.</small>
                </span>
                <span className="type-option__check" aria-hidden="true" />
              </label>

              <label className={`type-option ${!isHilang ? 'is-selected' : ''}`}>
                <input
                  type="radio"
                  name="type"
                  value="ditemukan"
                  checked={!isHilang}
                  onChange={() => update('type', 'ditemukan')}
                />
                <span className="type-option__icon type-option__icon--green">
                  <PackageCheck size={24} />
                </span>
                <span className="type-option__body">
                  <strong>Barang Ditemukan</strong>
                  <small>Saya menemukan barang dan ingin mengembalikannya.</small>
                </span>
                <span className="type-option__check" aria-hidden="true" />
              </label>
            </div>
          </section>

          <section className="form-card">
            <div className="form-card__head">
              <span className="form-card__step">2</span>
              <div>
                <h2>Detail barang</h2>
                <p>Informasi ini akan tampil pada halaman publik setelah diverifikasi.</p>
              </div>
            </div>

            <div className="form-grid">
              <label className={`field ${errors.name ? 'has-error' : ''}`}>
                <span className="field__label">Nama barang *</span>
                <div className="input-icon">
                  <Tag size={17} />
                  <input
                    name="name"
                    className="input"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Contoh: Dompet kulit hitam"
                    maxLength={80}
                  />
                </div>
                {errors.name ? (
                  <span className="field__error">{errors.name}</span>
                ) : (
                  <span className="field__hint">Sebutkan jenis dan ciri utama barang.</span>
                )}
              </label>

              <label className={`field ${errors.category ? 'has-error' : ''}`}>
                <span className="field__label">Kategori barang *</span>
                <select
                  name="category"
                  className="select"
                  value={form.category}
                  onChange={handleChange}
                >
                  <option value="">Pilih kategori…</option>
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                {errors.category && <span className="field__error">{errors.category}</span>}
              </label>

              <label className={`field ${errors.location ? 'has-error' : ''}`}>
                <span className="field__label">Lokasi kejadian *</span>
                <div className="input-icon">
                  <MapPin size={17} />
                  <select
                    name="location"
                    className="select"
                    value={form.location}
                    onChange={handleChange}
                  >
                    <option value="">Pilih lokasi…</option>
                    {LOCATIONS.map((location) => (
                      <option key={location} value={location}>
                        {location}
                      </option>
                    ))}
                    <option value={CUSTOM_LOCATION}>{CUSTOM_LOCATION}</option>
                  </select>
                </div>
                {form.location === CUSTOM_LOCATION && (
                  <div className="input-icon field__custom-location">
                    <MapPin size={17} />
                    <input
                      type="text"
                      name="customLocation"
                      className="input"
                      value={form.customLocation}
                      onChange={handleChange}
                      placeholder="Contoh: Kantin Pusat, Parkiran FEB, Masjid USU"
                      maxLength={80}
                      aria-label="Tulis lokasi kejadian"
                    />
                  </div>
                )}
                {errors.location && <span className="field__error">{errors.location}</span>}
              </label>

              <label className={`field ${errors.date ? 'has-error' : ''}`}>
                <span className="field__label">Tanggal kejadian *</span>
                <div className="input-icon">
                  <CalendarDays size={17} />
                  <input
                    type="date"
                    name="date"
                    className="input"
                    value={form.date}
                    onChange={handleChange}
                    max={today}
                  />
                </div>
                {errors.date ? (
                  <span className="field__error">{errors.date}</span>
                ) : (
                  <span className="field__hint">Tanggal barang hilang atau ditemukan.</span>
                )}
              </label>
            </div>

            <label className={`field ${errors.description ? 'has-error' : ''}`}>
              <span className="field__label">Deskripsi barang *</span>
              <textarea
                name="description"
                className="textarea"
                rows={5}
                value={form.description}
                onChange={handleChange}
                maxLength={600}
                placeholder="Jelaskan warna, merek, isi, kondisi, dan ciri khusus yang membedakan barang ini…"
              />
              <span className="field__hint field__hint--between">
                <span>Semakin detail, semakin mudah dikenali.</span>
                <span>{form.description.length}/600</span>
              </span>
              {errors.description && <span className="field__error">{errors.description}</span>}
            </label>
          </section>

          <section className="form-card">
            <div className="form-card__head">
              <span className="form-card__step">3</span>
              <div>
                <h2>Foto barang</h2>
                <p>Unggah foto yang jelas. Foto membantu proses verifikasi admin.</p>
              </div>
            </div>

            {form.photo ? (
              <div className="photo-preview">
                <img src={form.photo} alt="Pratinjau foto barang" />
                <div className="photo-preview__meta">
                  <span>
                    <Camera size={16} /> {form.photoName || 'foto-barang.jpg'}
                  </span>
                  <button type="button" className="btn btn--danger btn--sm" onClick={removePhoto}>
                    <Trash2 size={15} /> Hapus foto
                  </button>
                </div>
              </div>
            ) : (
              <label
                className={`upload-zone ${dragging ? 'is-dragging' : ''} ${
                  errors.photo ? 'has-error' : ''
                }`}
                onDragOver={(event) => {
                  event.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => handleFile(event.target.files?.[0])}
                />
                <span className="upload-zone__icon">
                  <UploadCloud size={26} />
                </span>
                <strong>Klik atau seret foto ke sini</strong>
                <span>JPG, PNG, atau WEBP · Maksimal 2 MB</span>
                <span className="upload-zone__or">
                  <ImagePlus size={14} /> Foto opsional, tetapi sangat disarankan
                </span>
              </label>
            )}
            {errors.photo && <span className="field__error">{errors.photo}</span>}
          </section>

          <section className="form-card">
            <div className="form-card__head">
              <span className="form-card__step">4</span>
              <div>
                <h2>Informasi pelapor</h2>
                <p>Kontak hanya dipakai admin untuk verifikasi dan tidak tampil publik.</p>
              </div>
            </div>

            <div className="form-grid">
              <label className={`field ${errors.contactName ? 'has-error' : ''}`}>
                <span className="field__label">Nama lengkap *</span>
                <div className="input-icon">
                  <User size={17} />
                  <input
                    name="contactName"
                    className="input"
                    value={form.contactName}
                    onChange={handleChange}
                    placeholder="Nama sesuai KTM"
                  />
                </div>
                {errors.contactName && <span className="field__error">{errors.contactName}</span>}
              </label>

              <label className={`field ${errors.nim ? 'has-error' : ''}`}>
                <span className="field__label">NIM (opsional)</span>
                <input
                  name="nim"
                  className="input"
                  inputMode="numeric"
                  value={form.nim}
                  onChange={handleChange}
                  placeholder="Contoh: 221402045"
                />
                {errors.nim ? (
                  <span className="field__error">{errors.nim}</span>
                ) : (
                  <span className="field__hint">Membantu admin memverifikasi identitas.</span>
                )}
              </label>

              <label className={`field ${errors.phone ? 'has-error' : ''}`}>
                <span className="field__label">Nomor WhatsApp *</span>
                <div className="input-icon">
                  <Phone size={17} />
                  <input
                    name="phone"
                    className="input"
                    inputMode="tel"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="0812xxxxxxx"
                  />
                </div>
                {errors.phone ? (
                  <span className="field__error">{errors.phone}</span>
                ) : (
                  <span className="field__hint">Tidak ditampilkan ke publik.</span>
                )}
              </label>

              <label className={`field ${errors.email ? 'has-error' : ''}`}>
                <span className="field__label">Email kampus (opsional)</span>
                <div className="input-icon">
                  <Mail size={17} />
                  <input
                    type="email"
                    name="email"
                    className="input"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="nama@students.usu.ac.id"
                  />
                </div>
                {errors.email && <span className="field__error">{errors.email}</span>}
              </label>
            </div>

            <div className="privacy-box">
              <LockKeyhole size={18} />
              <div>
                <strong>Privasi kamu terjaga</strong>
                <p>
                  Nomor telepon dan email tidak akan ditampilkan di halaman publik.
                  Pengguna lain harus melalui mekanisme permintaan kontak yang tercatat.
                </p>
              </div>
            </div>

            <label className="check-row">
              <input type="checkbox" defaultChecked />
              <span>
                Saya menyatakan informasi yang saya berikan benar dan bersedia dihubungi
                admin untuk verifikasi.
              </span>
            </label>
          </section>

          <div className="report-submit">
            <div className="report-submit__progress">
              <div className="progress">
                <span style={{ width: `${completion}%` }} />
              </div>
              <span>Kelengkapan form: {completion}%</span>
            </div>
            <div className="report-submit__actions">
              <Link to="/" className="btn btn--outline">
                Batal
              </Link>
              <button type="submit" className="btn btn--primary btn--lg" disabled={submitting}>
                {submitting ? (
                  <>
                    <span className="spinner" /> Mengirim laporan…
                  </>
                ) : (
                  <>
                    <FileCheck2 size={19} /> Kirim Laporan
                  </>
                )}
              </button>
            </div>
            <p className="report-submit__note">
              Dengan mengirim laporan, kamu menyetujui kebijakan privasi Campus Lost and Found.
            </p>
          </div>
        </form>

        <aside className="report-aside">
          <div className="aside-card aside-card--green">
            <span className="aside-card__icon">
              <ShieldCheck size={22} />
            </span>
            <h3>Setelah laporan dikirim</h3>
            <ol className="mini-steps">
              <li>
                <span>1</span>
                <div>
                  <strong>Tinjauan admin</strong>
                  <p>Laporan diperiksa maksimal 1×24 jam kerja.</p>
                </div>
              </li>
              <li>
                <span>2</span>
                <div>
                  <strong>Publikasi</strong>
                  <p>Laporan valid tampil di halaman pencarian.</p>
                </div>
              </li>
              <li>
                <span>3</span>
                <div>
                  <strong>Klaim &amp; serah terima</strong>
                  <p>Pemilik mengajukan klaim dengan bukti kepemilikan.</p>
                </div>
              </li>
            </ol>
          </div>

          <div className="aside-card">
            <h3>
              <Sparkles size={18} /> Tips laporan menarik
            </h3>
            <ul className="tips-list">
              <li>Tulis merek, warna, dan ukuran barang.</li>
              <li>Sebutkan ciri unik seperti stiker, goresan, atau isi barang.</li>
              <li>Gunakan foto yang terang dan tidak blur.</li>
              <li>Pilih lokasi terakhir barang terlihat dengan tepat.</li>
              <li>Jangan menuliskan data sensitif seperti PIN atau password.</li>
            </ul>
          </div>

          <div className="aside-card aside-card--soft">
            <h3>
              <Info size={18} /> Butuh bantuan?
            </h3>
            <p>
              Hubungi pengelola Lost &amp; Found USU di <strong>lostfound@usu.ac.id</strong>{' '}
              atau datang ke sekretariat kemahasiswaan.
            </p>
            <Link to="/tentang" className="text-btn">
              Pelajari alur aplikasi <ArrowRight size={14} />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
