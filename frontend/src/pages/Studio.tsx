import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FileAudio, Loader2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { api, listStudioJobs, type StudioJob } from '@/lib/api'

const kinds: { value: StudioJob['kind']; label: string; credits: number }[] = [
  { value: 'master', label: 'Mastering IA', credits: 1 },
  { value: 'stems', label: 'Separar stems', credits: 3 },
  { value: 'metadata', label: 'Analizar metadata', credits: 1 },
]

export function StudioPage() {
  const queryClient = useQueryClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [kind, setKind] = useState<StudioJob['kind']>('master')

  const jobs = useQuery({ queryKey: ['studio-jobs'], queryFn: listStudioJobs })

  const createJob = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('Selecciona un archivo de audio')
      const form = new FormData()
      form.append('audio', file)
      form.append('kind', kind)
      const { data } = await api.post<StudioJob>('/api/studio/jobs/', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      return data
    },
    onSuccess: () => {
      setFile(null)
      if (inputRef.current) inputRef.current.value = ''
      void queryClient.invalidateQueries({ queryKey: ['studio-jobs'] })
    },
  })

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Estudio con IA</h1>
        <p className="mt-2 text-gray-400">
          Sube tu canción y elige qué quieres generar.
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
            {kinds.map((k) => (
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
                <span className="text-xs text-gray-500">{k.credits} crédito(s)</span>
              </label>
            ))}
          </div>

          <Button
            className="mt-5 w-full"
            disabled={!file || createJob.isPending}
            onClick={() => createJob.mutate()}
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

          {createJob.isError && (
            <p className="mt-3 text-sm text-red-400">
              No se pudo crear el job. ¿Iniciaste sesión y el backend está activo?
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-ink-700 bg-ink-800/50 p-6">
          <h2 className="mb-4 text-lg font-medium">Tus jobs</h2>
          {jobs.isLoading && <p className="text-sm text-gray-500">Cargando…</p>}
          {jobs.isError && (
            <p className="text-sm text-gray-500">
              Sin datos (backend apagado o sin sesión).
            </p>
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
                  <span className="text-xs text-gray-400">{job.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
