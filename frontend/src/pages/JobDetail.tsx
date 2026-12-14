import { useQuery } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { getStudioJob } from '@/lib/api'

export function JobDetailPage() {
  const { id } = useParams()
  const job = useQuery({
    queryKey: ['studio-job', id],
    queryFn: () => getStudioJob(id!),
    enabled: Boolean(id),
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status === 'queued' || status === 'running' ? 2000 : false
    },
  })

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

      {job.data && (
        <div className="rounded-2xl border border-ink-700 bg-ink-800/50 p-6">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-semibold">Job #{job.data.id}</h1>
            <span className="rounded-full bg-angels-600/20 px-3 py-1 text-xs text-angels-300">
              {job.data.status}
            </span>
          </div>
          <dl className="mt-4 grid gap-2 text-sm text-gray-400 sm:grid-cols-2">
            <div>
              <dt className="text-gray-500">Tipo</dt>
              <dd className="text-gray-200">{job.data.kind}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Créditos</dt>
              <dd className="text-gray-200">{job.data.credits_cost}</dd>
            </div>
          </dl>

          {job.data.status === 'failed' && (
            <p className="mt-4 text-sm text-red-400">{job.data.error}</p>
          )}

          {job.data.outputs && (
            <div className="mt-5 space-y-2">
              <p className="text-sm text-gray-400">Resultados:</p>
              {Object.entries(job.data.outputs).map(([name, url]) => (
                <a
                  key={name}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-lg border border-ink-700 px-3 py-2 text-sm text-angels-300 hover:border-angels-500"
                >
                  Descargar {name}
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
