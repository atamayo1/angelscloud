import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { errorMessage } from '@/application/errors'
import { useAuth } from '@/application/auth-context'
import { Button } from '@/presentation/components/ui/button'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  const from = (location.state as { from?: string } | null)?.from ?? '/studio'

  const mutation = useMutation({
    mutationFn: () => login(username, password),
    onSuccess: () => navigate(from, { replace: true }),
  })

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-semibold tracking-tight">Entrar</h1>
      <p className="mt-2 text-gray-400">Accede a tu estudio musical.</p>

      <form
        className="mt-6 space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          mutation.mutate()
        }}
      >
        <div>
          <label className="mb-1 block text-sm text-gray-400">Usuario</label>
          <input
            className="w-full rounded-xl border border-ink-600 bg-ink-800 px-4 py-3 outline-none focus:border-angels-500"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-gray-400">Contraseña</label>
          <input
            type="password"
            className="w-full rounded-xl border border-ink-600 bg-ink-800 px-4 py-3 outline-none focus:border-angels-500"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </div>
        <Button className="w-full" type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Entrando…' : 'Entrar'}
        </Button>
        {mutation.isError && (
          <p className="text-sm text-red-400">
            {errorMessage(mutation.error, 'Credenciales inválidas.')}
          </p>
        )}
      </form>

      <p className="mt-6 text-sm text-gray-400">
        ¿No tienes cuenta?{' '}
        <Link to="/register" className="text-angels-300 hover:underline">
          Crear una
        </Link>
      </p>
    </div>
  )
}
