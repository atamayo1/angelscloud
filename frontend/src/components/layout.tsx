import { Cloud, Disc3, Home, Library } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { cn } from '@/lib/utils'

const nav = [
  { to: '/', label: 'Inicio', icon: Home, end: true },
  { to: '/studio', label: 'Estudio', icon: Cloud },
  { to: '/library', label: 'Biblioteca', icon: Library },
]

const YEAR = new Date().getFullYear()

export function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-ink-900">
      <header className="sticky top-0 z-20 border-b border-ink-700/70 bg-ink-900/80 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-4">
          <NavLink to="/" className="flex items-center gap-2 font-semibold">
            <span className="grid size-9 place-items-center rounded-xl bg-angels-600">
              <Disc3 className="size-5 text-white" />
            </span>
            <span className="text-lg tracking-tight">AngelsCloud</span>
          </NavLink>

          <nav className="flex items-center gap-1">
            {nav.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-400 transition-colors hover:text-white',
                    isActive && 'bg-ink-700 text-white',
                  )
                }
              >
                <Icon className="size-4" />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <NavLink
              to="/login"
              className="rounded-lg px-3 py-2 text-sm text-gray-300 hover:text-white"
            >
              Entrar
            </NavLink>
            <NavLink
              to="/register"
              className="rounded-xl bg-angels-600 px-4 py-2 text-sm font-medium text-white hover:bg-angels-500"
            >
              Crear cuenta
            </NavLink>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-ink-700/70 py-6 text-center text-xs text-gray-500">
        AngelsCloud · El Paraíso Musical · {YEAR}
      </footer>
    </div>
  )
}
