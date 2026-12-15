import { Shelf } from '@/presentation/components/catalog/Explore'
import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useDiscover } from '@/application/hooks/catalog'
import { GENRES, type TrackQuery } from '@/domain/track'
import { TrackCard } from '@/presentation/components/catalog/TrackCard'
import { cn } from '@/presentation/lib/utils'

export function DiscoverPage() {
  const [params, setParams] = useSearchParams()
  const genre = params.get('genre') ?? ''
  const ordering = (params.get('ordering') as TrackQuery['ordering']) ?? '-play_count'
  const [qInput, setQInput] = useState(params.get('q') ?? '')
  const [q, setQ] = useState(params.get('q') ?? '')

  useEffect(() => {
    const t = window.setTimeout(() => setQ(qInput.trim()), 300)
    return () => window.clearTimeout(t)
  }, [qInput])

  const query: TrackQuery = {
    ...(genre ? { genre } : {}),
    ...(q ? { q } : {}),
    ordering: ordering ?? '-play_count',
  }
  const tracks = useDiscover(query)

  const setGenre = (value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set('genre', value)
    else next.delete('genre')
    setParams(next)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Descubrir</h1>
        <p className="mt-1 text-sm text-gray-400">
          Escucha a la comunidad de AngelsCloud y descubre música independiente de Audius.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <label className="relative max-w-md">
          <span className="sr-only">Buscar en descubrir</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-500" />
          <input
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            type="search"
            placeholder="Buscar por título o artista…"
            className="h-10 w-full rounded-full border border-ink-700 bg-ink-800 pr-4 pl-9 text-sm text-gray-200 placeholder:text-gray-500 focus:border-cielo-500 focus:outline-none"
          />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por género">
          <button
            type="button"
            onClick={() => setGenre('')}
            aria-pressed={!genre}
            className={cn(
              'rounded-full px-4 py-1.5 text-sm transition-colors',
              !genre
                ? 'bg-gradient-to-r from-cielo-500 to-loto-400 font-semibold text-[#0b1020]'
                : 'border border-ink-700 text-gray-300 hover:border-cielo-500',
            )}
          >
            Todo
          </button>
          {GENRES.map((g) => (
            <button
              key={g.value}
              type="button"
              onClick={() => setGenre(g.value)}
              aria-pressed={genre === g.value}
              className={cn(
                'rounded-full px-4 py-1.5 text-sm transition-colors',
                genre === g.value
                  ? 'bg-gradient-to-r from-cielo-500 to-loto-400 font-semibold text-[#0b1020]'
                  : 'border border-ink-700 text-gray-300 hover:border-cielo-500',
              )}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {tracks.isLoading && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4" aria-label="Cargando">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="animate-pulse rounded-2xl border border-ink-700 bg-ink-800/60 p-3">
              <div className="aspect-square rounded-xl bg-ink-700" />
              <div className="mt-3 h-4 w-3/4 rounded bg-ink-700" />
              <div className="mt-2 h-3 w-1/2 rounded bg-ink-700" />
            </div>
          ))}
        </div>
      )}

      {tracks.isError && (
        <p className="rounded-2xl border border-ink-700 bg-ink-800/60 p-6 text-sm text-gray-400">
          No se pudieron cargar las publicaciones de la comunidad de AngelsCloud.
        </p>
      )}

      {tracks.data && tracks.data.length > 0 && (
        <>
          <p className="text-xs text-gray-500">
            AngelsCloud · {tracks.data.length} canción{tracks.data.length === 1 ? '' : 'es'}
            {q ? ` para «${q}»` : ''}
          </p>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            {tracks.data.map((t) => (
              <TrackCard key={t.id} track={t} queue={tracks.data} />
            ))}
          </div>
        </>
      )}
      {q || genre ? (
        <Shelf key={genre + ':' + q} grid query={{ genre, q }}
          title={q ? 'Resultados en Audius' : (GENRES.find(g => g.value === genre)?.label ?? 'Selección')} />
      ) : (
        <div className="space-y-10">
          <Shelf title="Tendencias de la semana" query={{}} />
          <Shelf title="Artistas por descubrir" query={{ feed: 'underground' }} />
          <Shelf title="Sonidos latinos" query={{ genre: 'urbano' }} />
          <Shelf title="Hip hop y rap" query={{ genre: 'hiphop' }} />
          <Shelf title="Electrónica" query={{ genre: 'electronica' }} />
        </div>
      )}
    </div>
  )
}
