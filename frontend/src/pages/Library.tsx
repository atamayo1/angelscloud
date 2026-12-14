import { useQuery } from '@tanstack/react-query'
import { Music2 } from 'lucide-react'
import { api } from '@/lib/api'

interface Track {
  id: number
  title: string
  status: string
  duration: number | null
}

export function LibraryPage() {
  const tracks = useQuery({
    queryKey: ['tracks'],
    queryFn: async () => {
      const { data } = await api.get<Track[]>('/api/tracks/')
      return data
    },
  })

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Tu biblioteca</h1>
      {tracks.isLoading && <p className="text-gray-500">Cargando…</p>}
      {tracks.isError && (
        <p className="text-gray-500">Sin datos (backend apagado o sin sesión).</p>
      )}
      {tracks.data && tracks.data.length === 0 && (
        <div className="rounded-2xl border border-dashed border-ink-600 p-12 text-center text-gray-500">
          <Music2 className="mx-auto mb-3 size-8" />
          Todavía no tienes tracks. Sube uno desde el Estudio.
        </div>
      )}
      <ul className="space-y-2">
        {tracks.data?.map((t) => (
          <li
            key={t.id}
            className="flex items-center justify-between rounded-xl border border-ink-700 bg-ink-800/50 px-4 py-3"
          >
            <span>{t.title}</span>
            <span className="text-xs text-gray-400">{t.status}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
