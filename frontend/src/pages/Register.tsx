import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { api, login } from '@/lib/api'

export function RegisterPage() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const mutation = useMutation({
    mutationFn: async () => {
      await api.post('/api/auth/register/', { username, email, password })
      await login({ username, password })
    },
    onSuccess: () => navigate('/studio'),
  })

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-semibold tracking-tight">Crear cuenta</h1>
      <p className="mt-2 text-gray-400">Empieza a producir en AngelsCloud.</p>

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
          <label className="mb-1 block text-sm text-gray-400">Email</label>
          <input
            type="email"
            className="w-full rounded-xl border border-ink-600 bg-ink-800 px-4 py-3 outline-none focus:border-angels-500"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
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
            autoComplete="new-password"
            minLength={8}
            required
          />
        </div>
        <Button className="w-full" type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Creando…' : 'Crear cuenta'}
        </Button>
        {mutation.isError && (
          <p className="text-sm text-red-400">
            No se pudo crear la cuenta (usuario/email ya existe o backend apagado).
          </p>
        )}
      </form>

      <p className="mt-6 text-sm text-gray-400">
        ¿Ya tienes cuenta?{' '}
        <Link to="/login" className="text-angels-300 hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  )
}
