import {
  CloudUpload,
  Coins,
  Compass,
  Home,
  Library,
  ListMusic,
  LogOut,
  Monitor,
  Moon,
  Search,
  Sun,
} from 'lucide-react'
import { Suspense, useState, type FormEvent } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '@/application/auth-context'
import { Logo } from '@/presentation/components/brand/Logo'
import { GlobalPlayer } from '@/presentation/components/player/GlobalPlayer'
import { useTheme } from '@/presentation/theme/useTheme'
import type { ThemePref } from '@/presentation/theme/ThemeContext'
import { cn } from '@/presentation/lib/utils'

const NAV = [
  { to: '/', label: 'Inicio', icon: Home, end: true },
  { to: '/discover', label: 'Descubrir', icon: Compass },
  { to: '/search', label: 'Buscar', icon: Search },
  { to: '/studio', label: 'Estudio IA', icon: CloudUpload },
  { to: '/library', label: 'Tu biblioteca', icon: Library },
  { to: '/playlists', label: 'Playlists', icon: ListMusic },
  { to: '/credits', label: 'Créditos', icon: Coins },
]

const MOBILE_NAV = [
  { to: '/', label: 'Inicio', icon: Home, end: true },
  { to: '/discover', label: 'Descubrir', icon: Compass },
  { to: '/search', label: 'Buscar', icon: Search },
  { to: '/studio', label: 'Estudio', icon: CloudUpload },
  { to: '/library', label: 'Biblioteca', icon: Library },
]

function ThemeToggle() {
  const { pref, setPref, resolved } = useTheme()
  const next: ThemePref = pref === 'dark' ? 'light' : pref === 'light' ? 'system' : 'dark'
  const label =
    pref === 'system' ? 'Tema del sistema' : pref === 'dark' ? 'Tema oscuro' : 'Tema claro'
  return (
    <button
      type="button"
      onClick={() => setPref(next)}
      aria-label={`Cambiar tema (actual: ${label})`}
      title={`${label} — clic para cambiar`}
      className="rounded-full border border-ink-700 p-2 text-gray-300 transition-colors hover:border-cielo-500 hover:text-gray-200"
    >
      {pref === 'system' ? (
        <Monitor className="size-4" />
      ) : resolved === 'dark' ? (
        <Moon className="size-4" />
      ) : (
        <Sun className="size-4" />
      )}
    </button>
  )
}

function SideNavLink({
  to,
  label,
  icon: Icon,
  end,
}: {
  to: string
  label: string
  icon: typeof Home
  end?: boolean
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
          isActive
            ? 'bg-ink-800 text-gray-200'
            : 'text-gray-400 hover:bg-ink-800/60 hover:text-gray-200',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span className="absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-full bg-gradient-to-b from-cielo-500 to-loto-400" />
          )}
          <Icon className={cn('size-5', isActive && 'text-cielo-400')} />
          {label}
        </>
      )}
    </NavLink>
  )
}

export function Layout() {
  const { status, user, logout } = useAuth()
  const navigate = useNavigate()
  const [q, setQ] = useState('')

  const submitSearch = (e: FormEvent) => {
    e.preventDefault()
    navigate(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : '/search')
  }

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-ink-900 text-gray-200">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-ink-700 bg-ink-800/60 p-4 lg:flex">
        <NavLink to="/" className="px-2 py-2" aria-label="AngelsCloud — Inicio">
          <Logo />
        </NavLink>
        <nav className="mt-4 flex flex-col gap-1" aria-label="Navegación principal">
          {NAV.map((item) => (
            <SideNavLink key={item.to} {...item} />
          ))}
        </nav>
        <div className="mt-auto space-y-3">
          <div
            className="rounded-2xl p-4 text-[#0b1020]"
            style={{ background: 'var(--ac-gradient-brand)' }}
          >
            <p className="font-display text-sm font-bold">Music in Heaven</p>
            <p className="mt-1 text-xs leading-relaxed text-[#0b1020]/75">
              Tu estudio con IA: master, stems y metadata en minutos.
            </p>
          </div>
          {status === 'auth' && user ? (
            <div className="flex items-center gap-2 px-1">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-cielo-500 to-loto-400 font-display text-sm font-bold text-[#0b1020]">
                {user.username.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{user.username}</p>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300"
                >
                  <LogOut className="size-3" /> Salir
                </button>
              </div>
              <ThemeToggle />
            </div>
          ) : status === 'anon' ? (
            <div className="flex items-center gap-2">
              <NavLink
                to="/login"
                className="flex-1 rounded-xl border border-ink-700 px-3 py-2 text-center text-sm text-gray-300 hover:border-cielo-500"
              >
                Entrar
              </NavLink>
              <NavLink
                to="/register"
                className="flex-1 rounded-xl bg-angels-500 px-3 py-2 text-center text-sm font-semibold text-[#0b1020] hover:bg-angels-400"
              >
                Crear cuenta
              </NavLink>
              <ThemeToggle />
            </div>
          ) : (
            <div className="flex justify-end px-1">
              <ThemeToggle />
            </div>
          )}
        </div>
      </aside>

      {/* Contenido */}
      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 border-b border-ink-700 bg-ink-900/85 backdrop-blur">
          <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center gap-3 px-4">
            <NavLink to="/" className="lg:hidden" aria-label="AngelsCloud — Inicio">
              <Logo />
            </NavLink>
            <form
              onSubmit={submitSearch}
              role="search"
              className="relative mx-auto w-full max-w-xl flex-1"
            >
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-500" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                type="search"
                name="q"
                placeholder="Buscar canciones, artistas, géneros…"
                aria-label="Buscar en AngelsCloud"
                className="h-10 w-full rounded-full border border-ink-700 bg-ink-800 pr-4 pl-9 text-sm text-gray-200 placeholder:text-gray-500 focus:border-cielo-500 focus:outline-none"
              />
            </form>
            {status === 'auth' && user && (
              <NavLink
                to="/credits"
                className="hidden items-center gap-1.5 rounded-full border border-ink-700 px-3 py-1.5 text-sm text-loto-300 hover:border-loto-400 sm:inline-flex"
                title="Tus créditos"
              >
                <Coins className="size-4" />
                {user.credits}
              </NavLink>
            )}
            <div className="lg:hidden">
              <ThemeToggle />
            </div>
            {status === 'anon' && (
              <div className="hidden items-center gap-2 sm:flex lg:hidden">
                <NavLink to="/login" className="text-sm text-gray-300 hover:text-white">
                  Entrar
                </NavLink>
              </div>
            )}
          </div>
        </header>

        <main className="page-content mx-auto w-full max-w-[1400px] px-4 pt-6 pb-48 lg:pb-36">
          <Suspense
            fallback={
              <div className="space-y-4" aria-label="Cargando página">
                <div className="h-9 w-56 animate-pulse rounded-lg bg-ink-700" />
                <div className="h-40 animate-pulse rounded-2xl bg-ink-700/70" />
                <div className="h-24 animate-pulse rounded-2xl bg-ink-700/50" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>

      {/* Navegación móvil */}
      <nav
        aria-label="Navegación móvil"
        className="mobile-navigation fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-ink-700 bg-ink-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        {MOBILE_NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium',
                isActive ? 'text-cielo-400' : 'text-gray-500',
              )
            }
          >
            <Icon className="size-5" />
            {label}
          </NavLink>
        ))}
      </nav>

      <GlobalPlayer />
    </div>
  )
}
