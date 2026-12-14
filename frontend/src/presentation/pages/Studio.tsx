import { FileAudio, Loader2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { errorMessage } from '@/application/errors'
import { useStudioJobs, useCreateStudioJob } from '@/application/hooks/studio'
import { useAuth } from '@/application/auth-context'
import { creditCost, STUDIO_KINDS, type StudioKind } from '@/domain/studio'
import { Button } from '@/presentation/components/ui/button'

export function StudioPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [kind, setKind] = useState<StudioKind>('master')

  const credits = user?.credits ?? 0
  const cost = creditCost(kind)
  const canAfford = credits >= cost

  const jobs = useStudioJobs()
  const createJob = useCreateStudioJob()

  const submit = () => {
    if (!file) return
    createJob.mutate(
      { file, kind },
      {
        onSuccess: (job) => {
          setFile(null)
          if (inputRef.current) inputRef.current.value = ''
          navigate(`/studio/jobs/${job.id}`)
        },
      },
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Estudio con IA</h1>
          <p className="mt-2 text-gray-400">
            Sube tu canción y elige qué quieres generar.
          </p>
        </div>
        <p className="rounded-lg border border-ink-700 px-3 py-1.5 text-sm text-gray-300">
          Créditos: <span className="text-angels-300">{credits}</span>
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-dashed border-ink-600 bg-ink-800/50 p-6">
          <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl py-10 text-center hover:bg-ink-700/40">
            <FileAudio className="size-10 text-angels-300" />
            <span className="text-sm text-gray-300">
              {file ? file.name : 'Arrastra o selecciona un audio (mp3 / wav)'}
            </span>
            <input
              ref={inputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>

          <div className="mt-4 space-y-2">
            {STUDIO_KINDS.map((k) => (
              <label
                key={k.value}
                className="flex cursor-pointer items-center justify-between rounded-lg border border-ink-700 px-3 py-2 text-sm hover:border-angels-500"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="kind"
                    value={k.value}
                    checked={kind === k.value}
                    onChange={() => setKind(k.value)}
                    className="accent-angels-500"
                  />
                  {k.label}
                </span>
                <span className="text-xs text-gray-500">
                  {k.credits} crédito(s)
                </span>
              </label>
            ))}
          </div>

          <Button
            className="mt-5 w-full"
            disabled={!file || !canAfford || createJob.isPending}
            onClick={submit}
          >
            {createJob.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Enviando…
              </>
            ) : (
              <>
                <Upload className="size-4" /> Generar
              </>
            )}
          </Button>

          {!canAfford && (
            <p className="mt-3 text-sm text-amber-400">
              Necesitas {cost} crédito(s) y tienes {credits}.{' '}
              <Link to="/credits" className="underline hover:text-amber-300">
                Comprar créditos
              </Link>
            </p>
          )}

          {createJob.isError && (
            <p className="mt-3 text-sm text-red-400">
              {errorMessage(createJob.error, 'No se pudo crear el job.')}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-ink-700 bg-ink-800/50 p-6">
          <h2 className="mb-4 text-lg font-medium">Tus jobs</h2>
          {jobs.isLoading && <p className="text-sm text-gray-500">Cargando…</p>}
          {jobs.isError && (
            <p className="text-sm text-gray-500">No se pudieron cargar tus jobs.</p>
          )}
          {jobs.data && jobs.data.length === 0 && (
            <p className="text-sm text-gray-500">Aún no has generado nada.</p>
          )}
          <ul className="space-y-2">
            {jobs.data?.map((job) => (
              <li key={job.id}>
                <Link
                  to={`/studio/jobs/${job.id}`}
                  className="flex items-center justify-between rounded-lg border border-ink-700 px-3 py-2 text-sm hover:border-angels-500"
                >
                  <span>
                    #{job.id} · {job.kind}
                  </span>
                  <span
                    className={
                      job.status === 'failed'
                        ? 'text-xs text-red-400'
                        : job.status === 'done'
                          ? 'text-xs text-emerald-400'
                          : 'text-xs text-gray-400'
                    }
                  >
                    {job.status}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
