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
  const Icon = ICONS[report?.icon] ?? ICONS.default
  const tone = report?.tone ?? 1

  if (report?.photo) {
    return (
      <div className={`item-photo item-photo--${variant} item-photo--upload ${className}`}>
        <img src={report.photo} alt={`Foto ${report.name}`} className="item-photo__img" />
      </div>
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
