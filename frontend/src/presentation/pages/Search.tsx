import { Music2, Search, UserRound } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useArtists } from '@/application/hooks/artist'
import { useDiscover } from '@/application/hooks/catalog'
import { GENRES, formatPlays } from '@/domain/track'
import { TrackRow } from '@/presentation/components/catalog/TrackRow'
import { coverGradient, initials } from '@/presentation/lib/cover'
import { cn } from '@/presentation/lib/utils'

export function SearchPage() {
  const [params] = useSearchParams()
  const q = (params.get('q') ?? '').trim()
  const tracks = useDiscover(q ? { q } : { ordering: '-play_count' })
  const artists = useArtists(q || undefined)

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">
          {q ? <>Resultados para «{q}»</> : 'Buscar'}
        </h1>
        {!q && (
          <p className="mt-1 text-sm text-gray-400">
            Usa el buscador superior para encontrar canciones y artistas. Empieza con un género:
          </p>
        )}
      </div>

      {!q && (
        <div className="flex flex-wrap gap-2">
          {GENRES.map((g) => (
            <Link
              key={g.value}
              to={`/discover?genre=${g.value}`}
              className="rounded-full border border-ink-700 bg-ink-800/60 px-4 py-2 text-sm text-gray-300 hover:border-cielo-500 hover:text-white"
            >
              {g.label}
            </Link>
          ))}
        </div>
      )}

      {q && (
        <>
          <section>
            <h2 className="mb-4 font-display text-xl font-semibold">Canciones</h2>
            {tracks.isLoading ? (
              <p className="text-gray-500">Buscando…</p>
            ) : tracks.data && tracks.data.length > 0 ? (
              <div className="rounded-2xl border border-ink-700 bg-ink-800/40 p-2">
                {tracks.data.map((t) => (
                  <TrackRow key={t.id} track={t} queue={tracks.data} />
                ))}
              </div>
            ) : (
              <p className="rounded-2xl border border-dashed border-ink-600 p-8 text-center text-sm text-gray-500">
                <Music2 className="mx-auto mb-2 size-6" />
                Sin canciones para «{q}».
              </p>
            )}
          </section>

          <section>
            <h2 className="mb-4 font-display text-xl font-semibold">Artistas</h2>
            {artists.isLoading ? (
              <p className="text-gray-500">Buscando…</p>
            ) : artists.data && artists.data.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {artists.data.map((a) => (
                  <Link
                    key={a.id}
                    to={`/artist/${a.slug}`}
                    className="group rounded-2xl border border-ink-700 bg-ink-800/60 p-5 transition-colors hover:border-loto-400/60"
                  >
                    <span
                      className={cn(
                        'grid size-14 place-items-center rounded-full bg-gradient-to-br font-display text-xl font-bold text-white',
                        coverGradient(a.name),
                      )}
                    >
                      {initials(a.name)}
                    </span>
                    <h3 className="mt-3 font-display text-lg font-semibold group-hover:underline">
                      {a.name}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {a.track_count} track{a.track_count === 1 ? '' : 's'} · {formatPlays(a.total_plays)} plays
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="rounded-2xl border border-dashed border-ink-600 p-8 text-center text-sm text-gray-500">
                <UserRound className="mx-auto mb-2 size-6" />
                Sin artistas para «{q}».
              </p>
            )}
          </section>
        </>
      )}

      {!q && tracks.data && tracks.data.length > 0 && (
        <section>
          <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-semibold">
            <Search className="size-5 text-cielo-400" /> Tendencias ahora
          </h2>
          <div className="rounded-2xl border border-ink-700 bg-ink-800/40 p-2">
            {tracks.data.slice(0, 6).map((t) => (
              <TrackRow key={t.id} track={t} queue={tracks.data} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
