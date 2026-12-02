import { Link } from 'react-router-dom'

export default function Logo({ light = false, compact = false }) {
  return (
    <Link to="/" className={`logo ${light ? 'logo--light' : ''}`} aria-label="Campus Lost and Found — Beranda">
      <span className="logo__mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" role="img">
          <defs>
            <linearGradient id="logoGradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#14855c" />
              <stop offset="100%" stopColor="#073a28" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="12" fill="url(#logoGradient)" />
          <path
            d="M20 8.5c-5.4 0-9.7 4.2-9.7 9.5 0 7 9.7 15 9.7 15s9.7-8 9.7-15c0-5.3-4.3-9.5-9.7-9.5Z"
            fill="#f2b64b"
          />
          <circle cx="20" cy="18" r="3.9" fill="#0a4a33" />
          <path
            d="M23.2 21.2 27 25"
            stroke="#f2b64b"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {!compact && (
        <span className="logo__text">
          <strong>Campus</strong>
          <span>Lost &amp; Found</span>
        </span>
      )}
    </Link>
  )
}
