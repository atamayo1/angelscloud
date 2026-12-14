import { ListMusic, Lock, Globe, Play } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { useAuth } from '@/application/auth-context'
import { usePlayerStore } from '@/application/player-store'
import { usePlaylist, useRemoveFromPlaylist } from '@/application/hooks/playlists'
import { TrackRow } from '@/presentation/components/catalog/TrackRow'
import { Button } from '@/presentation/components/ui/button'
import { coverGradient, initials } from '@/presentation/lib/cover'
import { cn } from '@/presentation/lib/utils'

export function PlaylistDetailPage() {
  const { id } = useParams()
  const playlistId = Number(id)
  const playlist = usePlaylist(playlistId)
  const removeFromPlaylist = useRemoveFromPlaylist()
  const playQueue = usePlayerStore((s) => s.playQueue)
  const { status, user } = useAuth()

  if (playlist.isLoading) return <p className="text-gray-500">Cargando playlist…</p>

  if (playlist.isError || !playlist.data) {
    return (
      <div className="rounded-2xl border border-dashed border-ink-600 p-12 text-center text-gray-500">
        <ListMusic className="mx-auto mb-3 size-8" />
        No encontramos esta playlist o es privada.
      </div>
    )
  }

  const p = playlist.data
  const isOwner = status === 'auth' && user?.id === p.user

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-end gap-5">
        <div
          className={cn(
            'grid size-36 shrink-0 place-items-center rounded-2xl bg-gradient-to-br font-display text-4xl font-bold text-white sm:size-44',
            coverGradient(p.title),
          )}
        >
          {initials(p.title)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.2em] text-gray-500 uppercase">
            Playlist {p.is_public ? <Globe className="size-3.5" /> : <Lock className="size-3.5" />}
            {p.is_public ? 'Pública' : 'Privada'}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-5xl">{p.title}</h1>
          {p.description && <p className="mt-2 max-w-xl text-gray-400">{p.description}</p>}
          <p className="mt-2 text-sm text-gray-500">
            {p.track_count} canción{p.track_count === 1 ? '' : 'es'}
          </p>
          {p.tracks.length > 0 && (
            <div className="mt-4">
              <Button size="lg" className="rounded-full" onClick={() => playQueue(p.tracks, 0)}>
                <Play className="size-4 fill-current" /> Reproducir todo
              </Button>
            </div>
          )}
        </div>
      </section>

      {p.tracks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ink-600 p-12 text-center text-gray-500">
          <ListMusic className="mx-auto mb-3 size-8" />
          Esta playlist está vacía. Añade canciones desde cualquier track con «+».
        </div>
      ) : (
        <div className="rounded-2xl border border-ink-700 bg-ink-800/40 p-2">
          {p.tracks.map((t, i) => (
            <TrackRow
              key={t.id}
              track={t}
              queue={p.tracks}
              rank={i}
              onRemove={
                isOwner
                  ? () => removeFromPlaylist.mutate({ playlistId: p.id, trackId: t.id })
                  : undefined
              }
            />
          ))}
        </div>
      )}
    </div>
  )
}
