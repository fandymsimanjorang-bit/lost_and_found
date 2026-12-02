import { statusMeta, typeMeta } from '../utils/helpers'

export function StatusBadge({ status, short = false, className = '' }) {
  const meta = statusMeta(status)
  return (
    <span className={`badge badge--${meta.tone} ${className}`} title={meta.description}>
      <span className="badge__dot" aria-hidden="true" />
      {short ? meta.short : meta.label}
    </span>
  )
}

export function TypeBadge({ type, className = '' }) {
  const meta = typeMeta(type)
  return <span className={`badge badge--${meta.tone} ${className}`}>{meta.label}</span>
}
