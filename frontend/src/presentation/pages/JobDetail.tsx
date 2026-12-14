import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  XCircle,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useStudioJob } from '@/application/hooks/studio'
import type { StudioStatus } from '@/domain/studio'
import { MasterABPlayer } from '@/presentation/components/master-ab-player'

const STATUS_META: Record<
  StudioStatus,
  { label: string; className: string; icon: typeof Clock }
> = {
  queued: {
    label: 'En cola',
    className: 'bg-ink-700 text-gray-300',
    icon: Clock,
  },
  running: {
    label: 'Procesando',
    className: 'bg-angels-600/20 text-angels-300',
    icon: Loader2,
  },
  done: {
    label: 'Listo',
    className: 'bg-emerald-500/15 text-emerald-300',
    icon: CheckCircle2,
  },
  failed: {
    label: 'Falló',
    className: 'bg-red-500/15 text-red-300',
    icon: XCircle,
  },
}

function isUrl(value: string): boolean {
  return value.startsWith('http://') || value.startsWith('https://') || value.startsWith('/')
}

export function JobDetailPage() {
  const { id } = useParams()
  const job = useStudioJob(id)

  return (
    <div className="space-y-6">
      <Link
        to="/studio"
        className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white"
      >
        <ArrowLeft className="size-4" /> Volver al estudio
      </Link>

      {job.isLoading && <p className="text-gray-500">Cargando job…</p>}
      {job.isError && <p className="text-red-400">No se pudo cargar el job.</p>}

      {job.data && (() => {
        const status = STATUS_META[job.data.status]
        const StatusIcon = status.icon
        const outputs = Object.entries(job.data.outputs ?? {})
        const masterUrl = job.data.outputs?.master
        const canCompare =
          job.data.kind === 'master' &&
          Boolean(masterUrl) &&
          Boolean(job.data.source_audio)
        const files = outputs.filter(
          ([name, value]) =>
            isUrl(value) && !(canCompare && name === 'master'),
        )
        const metrics = outputs.filter(([, value]) => !isUrl(value))

        return (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-semibold">Job #{job.data.id}</h1>
                <p className="mt-1 text-sm text-gray-500">
                  {job.data.kind === 'master' ? 'Mastering IA' : job.data.kind} ·{' '}
                  {job.data.credits_cost} crédito
                  {job.data.credits_cost === 1 ? '' : 's'}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${status.className}`}
              >
                <StatusIcon
                  className={`size-3.5 ${job.data.status === 'running' ? 'animate-spin' : ''}`}
                />
                {status.label}
              </span>
            </div>

            {job.data.status === 'failed' && (
              <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                {job.data.error || 'El procesamiento falló.'}
              </p>
            )}

            {canCompare && masterUrl && job.data.source_audio && (
              <MasterABPlayer
                beforeUrl={job.data.source_audio}
                afterUrl={masterUrl}
                beforeLufs={job.data.outputs?.input_lufs}
              />
            )}

            {files.length > 0 && (
              <div className="rounded-2xl border border-ink-700 bg-ink-800/50 p-5">
                <p className="text-sm font-medium">Archivos generados</p>
                <ul className="mt-3 space-y-2">
                  {files.map(([name, url]) => (
                    <li
                      key={name}
                      className="rounded-lg border border-ink-700 px-3 py-2"
                    >
                      <div className="flex items-center justify-between text-sm">
                        <span className="capitalize text-angels-300">
                          {name}
                        </span>
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          download
                          className="text-xs text-gray-500 hover:text-angels-300"
                        >
                          Descargar
                        </a>
                      </div>
                      {job.data.kind === 'stems' && (
                        <audio
                          controls
                          src={url}
                          preload="none"
                          className="mt-2 w-full"
                        />
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {metrics.length > 0 && (
              <dl className="grid gap-2 rounded-2xl border border-ink-700 bg-ink-800/50 p-5 text-sm sm:grid-cols-2">
                {metrics.map(([name, value]) => (
                  <div key={name}>
                    <dt className="capitalize text-gray-500">{name.replaceAll('_', ' ')}</dt>
                    <dd className="text-gray-200">{value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {job.data.kind === 'metadata' && job.data.status === 'done' && (
              <p className="text-sm text-emerald-300">
                Metadatos aplicados a tu track.{' '}
                <Link to="/library" className="underline">
                  Ver biblioteca
                </Link>
              </p>
            )}
          </>
        )
      })()}
    </div>
  )
}
