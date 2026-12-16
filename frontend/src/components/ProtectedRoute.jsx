import { Navigate, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'

export default function ProtectedRoute({ children }) {
  const { isAdmin, authReady } = useApp()
  const location = useLocation()

  // Tunggu pemeriksaan sesi Supabase agar admin tidak terlempar ke login
  // saat halaman di-refresh.
  if (!authReady) return null

  if (!isAdmin) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }

  return children
}
