import { Music2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTracks } from '@/application/hooks/library'

export function LibraryPage() {
  const tracks = useTracks()

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Tu biblioteca</h1>
        <Link
          to="/studio"
          className="rounded-xl bg-angels-600 px-4 py-2 text-sm font-medium text-white hover:bg-angels-500"
        >
          Subir audio
        </Link>
      </div>

      {tracks.isLoading && <p className="text-gray-500">Cargando…</p>}
      {tracks.isError && (
        <p className="text-gray-500">No se pudo cargar tu biblioteca.</p>
      )}

      {tracks.data && tracks.data.length === 0 && (
        <div className="rounded-2xl border border-dashed border-ink-600 p-12 text-center text-gray-500">
          <Music2 className="mx-auto mb-3 size-8" />
          Todavía no tienes tracks. Sube uno desde el Estudio.
        </div>
      )}

      <ul className="space-y-2">
        {tracks.data?.map((t) => {
          const meta = [
            t.bpm ? `${Math.round(t.bpm)} BPM` : null,
            t.musical_key || null,
            t.lufs != null ? `${t.lufs.toFixed(1)} LUFS` : null,
          ].filter(Boolean)

          return (
            <li
              key={t.id}
              className="rounded-xl border border-ink-700 bg-ink-800/50 px-4 py-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{t.title}</p>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {t.status}
                    {meta.length > 0 && ` · ${meta.join(' · ')}`}
                  </p>
                </div>
                <audio
                  controls
                  src={t.audio}
                  className="h-9 w-full max-w-xs"
                  preload="none"
                />
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
