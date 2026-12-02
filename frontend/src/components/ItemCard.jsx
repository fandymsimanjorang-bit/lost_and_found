import { ArrowUpRight, CalendarDays, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatDate } from '../utils/helpers'
import { StatusBadge, TypeBadge } from './Badges'
import ItemPhoto from './ItemPhoto'

export default function ItemCard({ report }) {
  return (
    <article className="item-card">
      <Link to={`/barang/${report.id}`} className="item-card__link" aria-label={`Lihat detail ${report.name}`}>
        <div className="item-card__media">
          <ItemPhoto report={report} />
          <div className="item-card__pills">
            <TypeBadge type={report.type} />
            <StatusBadge status={report.status} short />
          </div>
        </div>
        <div className="item-card__body">
          <h3 className="item-card__title">{report.name}</h3>
          <p className="item-card__meta">
            <MapPin size={15} aria-hidden="true" />
            <span>{report.location}</span>
          </p>
          <p className="item-card__meta">
            <CalendarDays size={15} aria-hidden="true" />
            <span>{formatDate(report.date)}</span>
          </p>
        </div>
        <div className="item-card__footer">
          <span className="chip chip--soft">{report.category}</span>
          <span className="item-card__more">
            Detail <ArrowUpRight size={15} aria-hidden="true" />
          </span>
        </div>
      </Link>
    </article>
  )
}
