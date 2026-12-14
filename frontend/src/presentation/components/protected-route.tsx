import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/application/auth-context'

export function ProtectedRoute() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <div className="py-16 text-center text-gray-500">Cargando…</div>
  }

  if (status !== 'auth') {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  return <Outlet />
}
