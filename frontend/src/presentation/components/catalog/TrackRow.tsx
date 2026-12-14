import { Pause, Play, PlayCircle, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePlayerStore } from '@/application/player-store'
import {
  formatDuration,
  formatPlays,
  genreLabel,
  type Track,
} from '@/domain/track'
import { coverGradient, initials } from '@/presentation/lib/cover'
import { cn } from '@/presentation/lib/utils'
import { AddToPlaylistButton, LikeButton } from './actions'

export function TrackRow({
  track,
  queue,
  rank,
  onRemove,
}: {
  track: Track
  queue?: Track[]
  rank?: number
  onRemove?: () => void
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
    <div
      className={cn(
        'group flex items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-ink-800',
        isCurrent && 'bg-ink-800',
      )}
    >
      <div className="w-6 shrink-0 text-center text-sm text-gray-500">
        {rank !== undefined ? (
          rank + 1
        ) : (
          <button
            type="button"
            onClick={handlePlay}
            aria-label={isCurrent && isPlaying ? `Pausar ${track.title}` : `Reproducir ${track.title}`}
            className="text-gray-400 hover:text-gray-200"
          >
            {isCurrent && isPlaying ? (
              <Pause className="mx-auto size-4 fill-current" />
            ) : (
              <Play className="mx-auto size-4 fill-current" />
            )}
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={handlePlay}
        aria-label={`Reproducir ${track.title}`}
        className={cn(
          'relative grid size-11 shrink-0 place-items-center rounded-lg bg-gradient-to-br text-sm font-bold text-white',
          coverGradient(track.title),
        )}
      >
        {initials(track.title)}
        <span className="absolute inset-0 grid place-items-center rounded-lg bg-black/35 opacity-0 transition-opacity group-hover:opacity-100">
          {isCurrent && isPlaying ? (
            <Pause className="size-5 fill-white text-white" />
          ) : (
            <Play className="size-5 fill-white text-white" />
          )}
        </span>
      </button>

      <div className="min-w-0 flex-1">
        <Link
          to={`/tracks/${track.id}`}
          className={cn(
            'block truncate text-sm font-medium hover:underline',
            isCurrent ? 'text-cielo-400' : 'text-gray-200',
          )}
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
          {' · '}
          {genreLabel(track.genre)}
          {track.bpm ? ` · ${Math.round(track.bpm)} BPM` : ''}
        </p>
      </div>

      <span className="hidden shrink-0 items-center gap-1 text-xs text-gray-500 md:inline-flex">
        <PlayCircle className="size-3.5" />
        {formatPlays(track.play_count)}
      </span>
      <span className="hidden w-10 shrink-0 text-right text-xs text-gray-500 sm:block">
        {formatDuration(track.duration)}
      </span>
      <LikeButton track={track} />
      <AddToPlaylistButton track={track} />
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Quitar de la playlist"
          title="Quitar de la playlist"
          className="rounded-full p-1 text-gray-400 hover:bg-ink-700 hover:text-gray-200"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}
