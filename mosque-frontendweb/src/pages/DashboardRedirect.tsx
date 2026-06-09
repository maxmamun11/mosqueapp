import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'

export default function DashboardRedirect() {
  const { user } = useAuthStore()
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />
  if (user.role === 'finance') return <Navigate to="/finance" replace />
  if (user.role === 'imam') return <Navigate to="/imam/dashboard" replace />
  return <Navigate to="/my-donations" replace />
}
