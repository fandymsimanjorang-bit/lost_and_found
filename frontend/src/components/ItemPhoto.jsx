import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Backpack,
  Calculator,
  CupSoda,
  Glasses,
  Headphones,
  IdCard,
  KeyRound,
  Laptop,
  Package,
  Shirt,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react'

const ICONS = {
  backpack: Backpack,
  calculator: Calculator,
  cup: CupSoda,
  glasses: Glasses,
  headphone: Headphones,
  idcard: IdCard,
  key: KeyRound,
  laptop: Laptop,
  phone: Smartphone,
  shirt: Shirt,
  wallet: Wallet,
  default: Package,
}

export default function ItemPhoto({ report, variant = 'card', className = '' }) {
  const [zoomed, setZoomed] = useState(false)
  const Icon = ICONS[report?.icon] ?? ICONS.default
  const tone = report?.tone ?? 1
  const canZoom =
  Boolean(report?.photo) &&
  (variant === 'detail' || variant === 'admin' || variant === 'detail-thumb')

  useEffect(() => {
    if (!zoomed) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setZoomed(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [zoomed])

  const handlePhotoClick = (e) => {
    if (!canZoom) return
    e.stopPropagation()
    setZoomed(true)
  }

  if (report?.photo) {
    return (
      <>
        <div className={`item-photo item-photo--${variant} item-photo--upload ${className}`}>
          <img
            src={report.photo}
            alt={`Foto ${report.name}`}
            className="item-photo__img"
            onClick={handlePhotoClick}
            style={canZoom ? { cursor: 'zoom-in' } : undefined}
          />
        </div>

        {zoomed &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              onClick={() => setZoomed(false)}
              role="dialog"
              aria-modal="true"
              aria-label={`Foto diperbesar ${report.name ?? 'barang'}`}
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 9999,
                backgroundColor: 'rgba(10, 15, 13, 0.85)',
                backdropFilter: 'blur(4px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '24px',
              }}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  position: 'relative',
                  maxWidth: '90vw',
                  maxHeight: '88vh',
                  backgroundColor: '#111815',
                  borderRadius: '16px',
                  padding: '14px',
                  boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setZoomed(false)}
                  aria-label="Tutup foto"
                  style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    width: '36px',
                    height: '36px',
                    borderRadius: '999px',
                    border: 'none',
                    backgroundColor: 'rgba(255, 255, 255, 0.92)',
                    color: '#111815',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <X size={18} />
                </button>

                <img
                  src={report.photo}
                  alt={`Foto ${report.name}`}
                  style={{
                    maxWidth: '84vw',
                    maxHeight: '78vh',
                    width: 'auto',
                    height: 'auto',
                    objectFit: 'contain',
                    borderRadius: '10px',
                    display: 'block',
                  }}
                />

                {report?.name && (
                  <span style={{ color: '#e5efe9', fontSize: '12.5px', fontWeight: 600 }}>
                    {report.name}
                  </span>
                )}
              </div>
            </div>,
            document.body
          )}
      </>
    )
  }

  return (
    <div
      className={`item-photo item-photo--${variant} tone-${tone} ${className}`}
      role="img"
      aria-label={`Ilustrasi ${report?.name ?? 'barang'}`}
    >
      <span className="item-photo__blob item-photo__blob--a" aria-hidden="true" />
      <span className="item-photo__blob item-photo__blob--b" aria-hidden="true" />
      <span className="item-photo__grid" aria-hidden="true" />
      {report?.category && <span className="item-photo__chip">{report.category}</span>}
      <span className="item-photo__icon">
        <Icon strokeWidth={1.35} aria-hidden="true" />
      </span>
      <span className="item-photo__caption">Foto ilustrasi</span>
    </div>
  )
}