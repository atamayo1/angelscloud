import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Sparkles, Upload, Wand2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { getHealth } from '@/lib/api'

const features = [
  {
    icon: Wand2,
    title: 'Mastering con IA',
    text: 'Sube tu track y recibe un master listo para publicar, con preview antes/después.',
  },
  {
    icon: Upload,
    title: 'Separación de stems',
    text: 'Extrae voz, batería, bajo e instrumental para remix, ensayo o mezcla.',
  },
  {
    icon: Sparkles,
    title: 'Metadata automática',
    text: 'BPM, tonalidad, loudness (LUFS) y duración detectados por ti.',
  },
]

export function HomePage() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
    retry: false,
  })

  return (
    <div className="space-y-16">
      <section className="relative overflow-hidden rounded-3xl border border-ink-700 bg-gradient-to-br from-ink-800 via-ink-900 to-angels-700/30 p-10 sm:p-16">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-angels-500/40 bg-angels-500/10 px-3 py-1 text-xs text-angels-300">
          <Sparkles className="size-3.5" /> MVP · Estudio con IA
        </p>
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
          Tu estudio musical en la nube.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-gray-400">
          Sube tu canción y sal con <strong className="text-gray-200">master</strong>,
          <strong className="text-gray-200"> stems</strong> y{' '}
          <strong className="text-gray-200">metadata</strong> listos. El paraíso
          musical donde el talento manda.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/studio">
            <Button size="lg">
              Abrir el Estudio <ArrowRight className="size-4" />
            </Button>
          </Link>
          <Link to="/register">
            <Button size="lg" variant="outline">
              Crear cuenta
            </Button>
          </Link>
        </div>

        <p className="mt-6 text-xs text-gray-500">
          API:{' '}
          {health.isLoading && 'conectando…'}
          {health.isError && 'sin conexión (inicia el backend)'}
          {health.data && (
            <span className="text-emerald-400">
              {health.data.service} v{health.data.version} · {health.data.status}
            </span>
          )}
        </p>
      </section>

      <section className="grid gap-5 sm:grid-cols-3">
        {features.map(({ icon: Icon, title, text }) => (
          <div
            key={title}
            className="rounded-2xl border border-ink-700 bg-ink-800/60 p-6"
          >
            <span className="grid size-11 place-items-center rounded-xl bg-angels-600/20 text-angels-300">
              <Icon className="size-5" />
            </span>
            <h3 className="mt-4 text-lg font-medium">{title}</h3>
            <p className="mt-2 text-sm text-gray-400">{text}</p>
          </div>
        ))}
      </section>
    </div>
  )
}
