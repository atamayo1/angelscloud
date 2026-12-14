import { Pause, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePlayerStore } from '@/application/player-store'
import { formatPlays, genreLabel, type Track } from '@/domain/track'
import { coverGradient, initials } from '@/presentation/lib/cover'
import { cn } from '@/presentation/lib/utils'
import { LikeButton } from './actions'

export function TrackCard({
  track,
  queue,
}: {
  track: Track
  queue?: Track[]
}) {
  const current = usePlayerStore((s) => s.queue[s.index])
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const playTrack = usePlayerStore((s) => s.playTrack)
  const togglePlay = usePlayerStore((s) => s.togglePlay)
  const isCurrent = current?.id === track.id

  const handlePlay = () => {
    if (isCurrent) togglePlay()
    else playTrack(track, queue)
  }

  return (
    <div className="group rounded-2xl border border-ink-700 bg-ink-800/60 p-3 transition-all hover:border-cielo-500/50 hover:bg-ink-800">
      <div
        className={cn(
          'relative aspect-square overflow-hidden rounded-xl bg-gradient-to-br',
          coverGradient(track.title),
        )}
      >
        <span className="absolute inset-0 grid place-items-center font-display text-5xl font-bold text-white/85">
          {initials(track.title)}
        </span>
        <div className="absolute top-2 right-2 rounded-full bg-black/35 backdrop-blur-sm">
          <LikeButton track={track} showCount={false} />
        </div>
        <button
          type="button"
          onClick={handlePlay}
          aria-label={isCurrent && isPlaying ? `Pausar ${track.title}` : `Reproducir ${track.title}`}
          className={cn(
            'absolute right-3 bottom-3 grid size-11 place-items-center rounded-full bg-cielo-500 text-[#0b1020] shadow-lg transition-all hover:scale-105',
            isCurrent
              ? 'opacity-100'
              : 'translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:opacity-100',
          )}
        >
          {isCurrent && isPlaying ? (
            <Pause className="size-5 fill-current" />
          ) : (
            <Play className="ml-0.5 size-5 fill-current" />
          )}
        </button>
      </div>
      <div className="mt-3 min-w-0 px-1 pb-1">
        <Link
          to={`/tracks/${track.id}`}
          className="block truncate text-sm font-medium text-gray-200 hover:underline"
        >
          {track.title}
        </Link>
        <p className="truncate text-xs text-gray-500">
          {track.artist_slug ? (
            <Link to={`/artist/${track.artist_slug}`} className="hover:text-gray-300 hover:underline">
              {track.artist_name ?? track.artist_slug}
            </Link>
          ) : (
            'Artista AngelsCloud'
          )}
        </p>
        <p className="mt-1 text-[11px] text-gray-500">
          {genreLabel(track.genre)} · {formatPlays(track.play_count)} plays
        </p>
      </div>
    </div>
  )
}
