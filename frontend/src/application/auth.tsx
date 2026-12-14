import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { AuthUser, RegisterData } from '@/domain/auth'
import {
  AuthContext,
  type AuthContextValue,
  type AuthStatus,
} from './auth-context'
import { useServices } from './services-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const { auth, tokens } = useServices()
  const [status, setStatus] = useState<AuthStatus>(() =>
    tokens.getAccess() ? 'loading' : 'anon',
  )
  const [user, setUser] = useState<AuthUser | null>(null)

  const logout = useCallback(() => {
    tokens.clear()
    setUser(null)
    setStatus('anon')
  }, [tokens])

  const refreshMe = useCallback(async () => {
    if (!tokens.getAccess()) return
    const me = await auth.me()
    setUser(me)
    setStatus('auth')
  }, [auth, tokens])

  useEffect(() => {
    let active = true
    if (!tokens.getAccess()) return

    auth
      .me()
      .then((me) => {
        if (!active) return
        setUser(me)
        setStatus('auth')
      })
      .catch(() => {
        if (active) logout()
      })

    return () => {
      active = false
    }
  }, [auth, tokens, logout])

  useEffect(() => {
    const handler = () => logout()
    window.addEventListener('auth:logout', handler)
    return () => window.removeEventListener('auth:logout', handler)
  }, [logout])

  const login = useCallback(
    async (username: string, password: string) => {
      await auth.login({ username, password })
      const me = await auth.me()
      setUser(me)
      setStatus('auth')
    },
    [auth],
  )

  const register = useCallback(
    async (payload: RegisterData) => {
      await auth.register(payload)
      await login(payload.username, payload.password)
    },
    [auth, login],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      isAuthenticated: status === 'auth',
      login,
      register,
      logout,
      refreshMe,
    }),
    [status, user, login, register, logout, refreshMe],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
