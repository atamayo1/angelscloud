import { Check, Copy, Disc3, Music2, PlayCircle, UserRound } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { usePublicArtist } from '@/application/hooks/artist'
import { formatPlays } from '@/domain/track'
import { TrackRow } from '@/presentation/components/catalog/TrackRow'
import { coverGradient, initials } from '@/presentation/lib/cover'
import { useDocumentMeta } from '@/presentation/lib/meta'
import { cn } from '@/presentation/lib/utils'

export function ArtistPage() {
  const { slug } = useParams()
  const artist = usePublicArtist(slug)
  const [copied, setCopied] = useState(false)

  useDocumentMeta(
    artist.data ? `${artist.data.name} · AngelsCloud` : 'Artista · AngelsCloud',
    artist.data?.bio || 'Escucha música en AngelsCloud.',
  )

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const latest = useMemo(() => {
    if (!artist.data) return []
    return [...artist.data.tracks]
      .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
      .slice(0, 5)
  }, [artist.data])

  if (artist.isLoading) {
    return <p className="text-gray-500">Cargando artista…</p>
  }

  if (artist.isError || !artist.data) {
    return (
      <div className="rounded-2xl border border-dashed border-ink-600 p-12 text-center text-gray-500">
        <UserRound className="mx-auto mb-3 size-8" />
        No encontramos este artista.
      </div>
    )
  }

  const { name, bio, tracks, track_count, total_plays } = artist.data

  return (
    <div className="space-y-8">
      <section>
        <div
          className={cn(
            'h-36 rounded-3xl bg-gradient-to-br sm:h-44',
            coverGradient(name),
          )}
          aria-hidden="true"
        />
        <div className="flex flex-wrap items-end gap-4 px-2">
          <span
            className={cn(
              '-mt-12 grid size-24 shrink-0 place-items-center rounded-full border-4 border-ink-900 bg-gradient-to-br font-display text-3xl font-bold text-white',
              coverGradient(name),
            )}
          >
            {initials(name)}
          </span>
          <div className="min-w-0 flex-1 pt-2">
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              {name}
            </h1>
            <p className="mt-1 max-w-xl text-sm text-gray-400">
              {bio || 'Artista en AngelsCloud.'}
            </p>
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-400">
              <span className="inline-flex items-center gap-1.5">
                <Disc3 className="size-4 text-cielo-400" />
                {track_count} track{track_count === 1 ? '' : 's'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <PlayCircle className="size-4 text-loto-400" />
                {formatPlays(total_plays)} reproducciones
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-2 rounded-full border border-ink-700 px-4 py-2 text-sm text-gray-300 transition-colors hover:border-cielo-500"
          >
            {copied ? (
              <Check className="size-4 text-emerald-400" />
            ) : (
              <Copy className="size-4" />
            )}
            {copied ? 'Copiado' : 'Compartir perfil'}
          </button>
        </div>
      </section>

      {tracks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ink-600 p-12 text-center text-gray-500">
          <Music2 className="mx-auto mb-3 size-8" />
          Este artista todavía no ha publicado canciones.
        </div>
      ) : (
        <>
          <section>
            <h2 className="mb-4 font-display text-xl font-semibold">Tracks populares</h2>
            <div className="rounded-2xl border border-ink-700 bg-ink-800/40 p-2">
              {tracks.map((track, i) => (
                <TrackRow key={track.id} track={track} queue={tracks} rank={i} />
              ))}
            </div>
          </section>

          {latest.length > 0 && (
            <section>
              <h2 className="mb-4 font-display text-xl font-semibold">Últimos lanzamientos</h2>
              <div className="rounded-2xl border border-ink-700 bg-ink-800/40 p-2">
                {latest.map((track) => (
                  <TrackRow key={track.id} track={track} queue={tracks} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
