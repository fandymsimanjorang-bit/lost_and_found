import { useMemo } from 'react'
import {
  ArrowDownUp,
  Filter,
  MapPin,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import ItemCard from '../components/ItemCard'
import { useApp } from '../context/AppContext'
import {
  CATEGORIES,
  LOCATIONS,
  PUBLIC_STATUSES,
  STATUS_META,
} from '../data/mockData'
import { isPublicStatus, normalize, sortByNewest, statusMeta, typeMeta } from '../utils/helpers'

const SORT_OPTIONS = [
  { value: 'terbaru', label: 'Terbaru' },
  { value: 'terlama', label: 'Terlama' },
  { value: 'nama', label: 'Nama A–Z' },
]

export default function ItemsPage() {
  const { reports } = useApp()
  const [params, setParams] = useSearchParams()

  const q = params.get('q') ?? ''
  const tipe = params.get('tipe') ?? 'semua'
  const kategori = params.get('kategori') ?? 'semua'
  const lokasi = params.get('lokasi') ?? 'semua'
  const status = params.get('status') ?? 'semua'
  const sort = params.get('sort') ?? 'terbaru'

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (!value || value === 'semua') next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  const resetFilters = () => setParams(tipe !== 'semua' ? { tipe } : {}, { replace: true })

  // Gabungkan fakultas dengan lokasi yang sudah dipakai laporan lama,
  // supaya filter tetap bisa memilih data demo/seed sebelumnya.
  const locationOptions = useMemo(() => {
    const options = new Set(LOCATIONS)
    reports.forEach((report) => {
      if (report.location) options.add(report.location)
    })
    return [...options]
  }, [reports])

  const filtered = useMemo(() => {
    const term = normalize(q)
    let list = reports.filter((report) => isPublicStatus(report.status))

    if (tipe !== 'semua') list = list.filter((report) => report.type === tipe)
    if (kategori !== 'semua') list = list.filter((report) => report.category === kategori)
    if (lokasi !== 'semua') list = list.filter((report) => report.location === lokasi)
    if (status !== 'semua') list = list.filter((report) => report.status === status)
    if (term) {
      list = list.filter((report) =>
        [report.name, report.description, report.category, report.location]
          .join(' ')
          .toLowerCase()
          .includes(term),
      )
    }

    if (sort === 'terlama') {
      return [...list].sort((a, b) => -sortByNewest(a, b))
    }
    if (sort === 'nama') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name, 'id'))
    }
    return [...list].sort(sortByNewest)
  }, [reports, q, tipe, kategori, lokasi, status, sort])

  const activeFilters = [
    kategori !== 'semua' && { key: 'kategori', label: kategori },
    lokasi !== 'semua' && { key: 'lokasi', label: lokasi },
    status !== 'semua' && { key: 'status', label: statusMeta(status).label },
  ].filter(Boolean)

  return (
    <div className="page page--items">
      <section className="page-hero page-hero--compact">
        <div className="container">
          <span className="eyebrow">
            <SlidersHorizontal size={14} /> Jelajahi laporan
          </span>
          <h1>Barang Hilang &amp; Ditemukan</h1>
          <p>
            Telusuri laporan yang sudah diverifikasi admin. Gunakan pencarian dan filter
            untuk menemukan barangmu lebih cepat.
          </p>
          <div className="tabs tabs--page" role="tablist" aria-label="Tipe laporan">
            {[
              { key: 'semua', label: 'Semua Laporan' },
              { key: 'hilang', label: 'Barang Hilang' },
              { key: 'ditemukan', label: 'Barang Ditemukan' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={tipe === item.key}
                className={`tabs__btn ${tipe === item.key ? 'is-active' : ''}`}
                onClick={() => updateParam('tipe', item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="container items-layout">
        <div className="filter-card">
          <div className="filter-card__search">
            <Search size={19} aria-hidden="true" />
            <input
              type="search"
              value={q}
              onChange={(event) => updateParam('q', event.target.value)}
              placeholder="Cari nama barang, deskripsi, atau lokasi…"
              aria-label="Cari barang"
            />
            {q && (
              <button type="button" className="filter-card__clear" onClick={() => updateParam('q', '')} aria-label="Hapus pencarian">
                <X size={16} />
              </button>
            )}
          </div>

          <div className="filter-card__grid">
            <label className="field field--compact">
              <span className="field__label">Kategori</span>
              <select className="select" value={kategori} onChange={(event) => updateParam('kategori', event.target.value)}>
                <option value="semua">Semua kategori</option>
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className="field field--compact">
              <span className="field__label">Lokasi</span>
              <select className="select" value={lokasi} onChange={(event) => updateParam('lokasi', event.target.value)}>
                <option value="semua">Semua lokasi</option>
                {locationOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className="field field--compact">
              <span className="field__label">Status</span>
              <select className="select" value={status} onChange={(event) => updateParam('status', event.target.value)}>
                <option value="semua">Semua status</option>
                {PUBLIC_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {STATUS_META[item].label}
                  </option>
                ))}
              </select>
            </label>

            <label className="field field--compact">
              <span className="field__label">
                <ArrowDownUp size={13} /> Urutkan
              </span>
              <select className="select" value={sort} onChange={(event) => updateParam('sort', event.target.value)}>
                {SORT_OPTIONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {activeFilters.length > 0 && (
            <div className="filter-card__active">
              <span>
                <Filter size={14} /> Filter aktif:
              </span>
              {activeFilters.map((filter) => (
                <button
                  key={filter.key}
                  type="button"
                  className="chip chip--removable"
                  onClick={() => updateParam(filter.key, 'semua')}
                >
                  {filter.label} <X size={13} />
                </button>
              ))}
              <button type="button" className="text-btn" onClick={resetFilters}>
                <RotateCcw size={14} /> Reset
              </button>
            </div>
          )}
        </div>

        <div className="results-bar">
          <p>
            Menampilkan <strong>{filtered.length}</strong> laporan
            {q ? (
              <>
                {' '}
                untuk <strong>“{q}”</strong>
              </>
            ) : null}
          </p>
          <span className="results-bar__hint">
            <MapPin size={14} /> Hanya laporan terverifikasi yang tampil publik
          </span>
        </div>

        {filtered.length > 0 ? (
          <div className="item-grid item-grid--wide">
            {filtered.map((report) => (
              <ItemCard key={report.id} report={report} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={SearchX}
            title="Barang tidak ditemukan"
            description="Coba kata kunci lain, longgarkan filter, atau buat laporan agar pengguna lain dapat membantumu."
            action={
              <div className="empty-state__actions">
                <button type="button" className="btn btn--outline btn--sm" onClick={resetFilters}>
                  <RotateCcw size={16} /> Reset filter
                </button>
                <Link to="/lapor?tipe=hilang" className="btn btn--primary btn--sm">
                  Laporkan barang hilang
                </Link>
              </div>
            }
          />
        )}

        <p className="items-note">
          {typeMeta('hilang').label} dan {typeMeta('ditemukan').label} di atas telah melewati
          proses verifikasi admin. Hubungi pelapor hanya melalui mekanisme yang tersedia di
          halaman detail.
        </p>
      </div>
    </div>
  )
}
