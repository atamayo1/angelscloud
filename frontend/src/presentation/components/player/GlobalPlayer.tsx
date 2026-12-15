import { Artwork, SaveSong } from '../catalog/Explore'
import {
  ListMusic,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/application/auth-context'
import { usePlayerStore } from '@/application/player-store'
import { useServices } from '@/application/services-context'
import { formatDuration } from '@/domain/track'
import { coverGradient } from '@/presentation/lib/cover'
import { cn } from '@/presentation/lib/utils'
import { AddToPlaylistButton, LikeButton } from '../catalog/actions'
import { Waveform } from './Waveform'

function TransportControls({ large = false }: { large?: boolean }) {
  const shuffle = usePlayerStore((s) => s.shuffle)
  const repeat = usePlayerStore((s) => s.repeat)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle)
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat)
  const togglePlay = usePlayerStore((s) => s.togglePlay)
  const next = usePlayerStore((s) => s.next)
  const previous = usePlayerStore((s) => s.previous)
  const rate = usePlayerStore((s) => s.rate)
  const cycleRate = usePlayerStore((s) => s.cycleRate)

  const iconBtn = (active: boolean) =>
    cn(
      'rounded-full p-2 transition-colors hover:bg-ink-700',
      active ? 'text-loto-400' : 'text-gray-400 hover:text-gray-200',
    )

  return (
    <div className="flex items-center justify-center gap-1.5 sm:gap-3">
      <button
        type="button"
        onClick={toggleShuffle}
        aria-pressed={shuffle}
        aria-label="Reproducción aleatoria"
        title="Aleatorio"
        className={cn(iconBtn(shuffle), 'max-sm:hidden')}
      >
        <Shuffle className={large ? 'size-6' : 'size-5'} />
      </button>
      <button
        type="button"
        onClick={() => previous()}
        aria-label="Anterior"
        className="rounded-full p-2 text-gray-300 transition-colors hover:bg-ink-700 hover:text-white"
      >
        <SkipBack className={cn(large ? 'size-7' : 'size-6', 'fill-current')} />
      </button>
      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
        className={cn(
          'grid place-items-center rounded-full bg-gradient-to-br from-cielo-500 to-loto-400 text-[#0b1020] shadow-lg transition-transform hover:scale-105',
          large ? 'size-16' : 'size-11',
        )}
      >
        {isPlaying ? (
          <Pause className={large ? 'size-8 fill-current' : 'size-5 fill-current'} />
        ) : (
          <Play className={cn('fill-current', large ? 'ml-1 size-8' : 'ml-0.5 size-5')} />
        )}
      </button>
      <button
        type="button"
        onClick={() => next(true)}
        aria-label="Siguiente"
        className="rounded-full p-2 text-gray-300 transition-colors hover:bg-ink-700 hover:text-white"
      >
        <SkipForward className={cn(large ? 'size-7' : 'size-6', 'fill-current')} />
      </button>
      <button
        type="button"
        onClick={cycleRepeat}
        aria-label={
          repeat === 'one'
            ? 'Repetir una canción'
            : repeat === 'all'
              ? 'Repetir cola'
              : 'Repetir desactivado'
        }
        title="Repetir"
        className={cn(iconBtn(repeat !== 'off'), 'max-sm:hidden')}
      >
        {repeat === 'one' ? (
          <Repeat1 className={large ? 'size-6' : 'size-5'} />
        ) : (
          <Repeat className={large ? 'size-6' : 'size-5'} />
        )}
      </button>
      <button
        type="button"
        onClick={cycleRate}
        aria-label="Velocidad de reproducción"
        title="Velocidad"
        className="hidden rounded-full px-2 py-1 text-xs font-semibold text-gray-400 hover:bg-ink-700 hover:text-gray-200 sm:block"
      >
        {rate}×
      </button>
    </div>
  )
}

export function GlobalPlayer() {
  const queue = usePlayerStore((s) => s.queue)
  const index = usePlayerStore((s) => s.index)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const currentTime = usePlayerStore((s) => s.currentTime)
  const duration = usePlayerStore((s) => s.duration)
  const volume = usePlayerStore((s) => s.volume)
  const muted = usePlayerStore((s) => s.muted)
  const error = usePlayerStore((s) => s.error)
  const seek = usePlayerStore((s) => s.seek)
  const setVolume = usePlayerStore((s) => s.setVolume)
  const toggleMute = usePlayerStore((s) => s.toggleMute)
  const playTrack = usePlayerStore((s) => s.playTrack)
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue)
  const clearQueue = usePlayerStore((s) => s.clearQueue)

  const { status } = useAuth()
  const { tracks } = useServices()
  const [queueOpen, setQueueOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const lastRegisteredRef = useRef<number | null>(null)

  const track = queue[index]

  // Registrar la reproducción una sola vez por cambio de canción (solo sesión).
  useEffect(() => {
    if (!track || track.audius || !isPlaying || status !== 'auth') return
    if (lastRegisteredRef.current === track.id) return
    lastRegisteredRef.current = track.id
    tracks.registerPlay(track.id).catch(() => undefined)
  }, [track, isPlaying, status, tracks])

  // Atajos de teclado (espacio, flechas, N/P) fuera de campos de texto.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return
      }
      const state = usePlayerStore.getState()
      if (!state.queue.length) return
      if (e.code === 'Space') {
        e.preventDefault()
        state.togglePlay()
      } else if (e.key === 'ArrowRight') {
        state.seek(state.currentTime + 10)
      } else if (e.key === 'ArrowLeft') {
        state.seek(state.currentTime - 10)
      } else if (e.key.toLowerCase() === 'n') {
        state.next(true)
      } else if (e.key.toLowerCase() === 'p') {
        state.previous()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!track) return null

  return (
    <>
      {error && (
        <div
          role="alert"
          className="player-message fixed inset-x-0 bottom-40 z-50 mx-auto w-fit max-w-[92vw] rounded-full border border-ink-700 bg-ink-800 px-4 py-2 text-center text-xs shadow-xl lg:bottom-24"
          style={{ color: 'var(--error)' }}
        >
          {error}
        </div>
      )}

      {/* Panel de cola */}
      {queueOpen && (
        <div className="player-queue fixed right-3 bottom-44 z-50 w-[min(92vw,360px)] rounded-2xl border border-ink-700 bg-ink-800 shadow-2xl sm:right-5 lg:bottom-28">
          <div className="flex items-center justify-between border-b border-ink-700 px-4 py-3">
            <h2 className="text-sm font-semibold">Cola ({queue.length})</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearQueue}
                className="text-xs text-gray-400 hover:text-gray-200"
              >
                Vaciar
              </button>
              <button
                type="button"
                onClick={() => setQueueOpen(false)}
                aria-label="Cerrar cola"
                className="rounded-full p-1 text-gray-400 hover:bg-ink-700 hover:text-gray-200"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>
          <ul className="max-h-72 overflow-auto p-2">
            {queue.map((t, i) => (
              <li
                key={`${t.id}-${i}`}
                className={cn(
                  'flex items-center gap-2 rounded-lg px-2 py-1.5',
                  i === index ? 'bg-ink-700' : 'hover:bg-ink-700/60',
                )}
              >
                <button
                  type="button"
                  onClick={() => playTrack(t, queue)}
                  className="min-w-0 flex-1 truncate text-left text-sm"
                >
                  <span className={i === index ? 'text-cielo-400' : 'text-gray-200'}>
                    {t.title}
                  </span>
                  <span className="block truncate text-xs text-gray-500">
                    {t.artist_name ?? 'Artista AngelsCloud'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => removeFromQueue(i)}
                  aria-label={`Quitar ${t.title} de la cola`}
                  className="rounded-full p-1 text-gray-500 hover:bg-ink-600 hover:text-gray-200"
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Barra persistente */}
      <div className="player-bar fixed right-0 bottom-16 left-0 z-40 border-t border-ink-700 bg-ink-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:bottom-0 lg:left-60">
        <div className="mx-auto flex max-w-[1600px] items-center gap-3 px-3 py-2 sm:px-5">
          <div className="flex max-w-[40%] min-w-0 items-center gap-3 sm:w-64 sm:max-w-none">
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="Abrir reproductor completo"
              className={cn(
                'relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-gradient-to-br font-display text-sm font-bold text-white',
                coverGradient(track.title),
              )}
            >
              <Artwork track={track} eager />
              {isPlaying && (
                <span className="absolute inset-x-0 bottom-0 flex h-3 items-end justify-center gap-0.5 pb-0.5">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="w-1 animate-pulse rounded-full bg-white"
                      style={{ height: `${6 + (i % 2) * 4}px` }}
                    />
                  ))}
                </span>
              )}
            </button>
            <div className="min-w-0">
              {track.audius ? (
                <a href={track.audius.url} target="_blank" rel="noreferrer" className="block truncate text-sm font-medium hover:underline">{track.title}</a>
              ) : <Link
                to={`/tracks/${track.id}`}
                className="block truncate text-sm font-medium text-gray-200 hover:underline"
              >
                {track.title}
              </Link>}
              <p className="truncate text-xs text-gray-500">
                {track.audius ? (
                  <a href={track.audius.artistUrl} target="_blank" rel="noreferrer" className="hover:underline">{track.artist_name} · Audius</a>
                ) : track.artist_slug ? (
                  <Link to={`/artist/${track.artist_slug}`} className="hover:text-gray-300 hover:underline">
                    {track.artist_name ?? track.artist_slug}
                  </Link>
                ) : (
                  'Artista AngelsCloud'
                )}
              </p>
            </div>
            <div className="hidden sm:block">
              {track.audius ? <SaveSong track={track} /> : <LikeButton track={track} showCount={false} />}
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col items-center">
            <TransportControls />
            <div className="mt-0.5 hidden w-full max-w-xl items-center gap-2 sm:flex">
              <span className="w-9 text-right text-[11px] text-gray-500 tabular-nums">
                {formatDuration(currentTime)}
              </span>
              <div className="min-w-0 flex-1">
                <Waveform
                  peaks={track.waveform_peaks}
                  key={track.id} audioUrl={track.audius ? '' : track.audio}
                  currentTime={currentTime}
                  duration={duration || track.duration || 0}
                  onSeek={seek}
                  height={28}
                  label="Progreso de reproducción"
                />
              </div>
              <span className="w-9 text-[11px] text-gray-500 tabular-nums">
                {formatDuration(duration || track.duration)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:w-64 sm:justify-end">
            <div className="hidden items-center gap-1 md:flex">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Activar sonido' : 'Silenciar'}
                className="rounded-full p-2 text-gray-400 hover:bg-ink-700 hover:text-gray-200"
              >
                {muted || volume === 0 ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Volumen"
                className="w-20 accent-[#61b4f4]"
              />
            </div>
            <button
              type="button"
              onClick={() => setQueueOpen((v) => !v)}
              aria-pressed={queueOpen}
              aria-label="Mostrar cola"
              className={cn(
                'rounded-full p-2 hover:bg-ink-700',
                queueOpen ? 'text-loto-400' : 'text-gray-400 hover:text-gray-200',
              )}
            >
              <ListMusic className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="Reproductor completo"
              className="rounded-full p-2 text-gray-400 hover:bg-ink-700 hover:text-gray-200"
            >
              <Maximize2 className="size-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Reproductor completo */}
      {expanded && (
        <div
          className="fixed inset-0 z-[60] flex flex-col overflow-auto"
          style={{ background: 'var(--ac-gradient-heaven)' }}
          role="dialog"
          aria-modal="true"
          aria-label={`Reproductor: ${track.title}`}
        >
          <div className="flex items-center justify-between p-4">
            <span className="text-xs font-semibold tracking-[0.2em] text-gray-400 uppercase">
              Reproduciendo
            </span>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Minimizar reproductor"
              className="rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20"
            >
              <Minimize2 className="size-5" />
            </button>
          </div>
          <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-6 px-6 pb-16">
            <div
              className={cn(
                'relative grid aspect-square w-full max-w-sm overflow-hidden place-items-center rounded-3xl bg-gradient-to-br shadow-2xl',
                coverGradient(track.title),
              )}
            >
              <span className="font-display text-7xl font-bold text-white/90">
                <Artwork track={track} eager />
              </span>
            </div>
            <div className="w-full text-center">
              <h2 className="font-display text-2xl font-bold">{track.title}</h2>
              <p className="mt-1 text-gray-400">
                {track.audius ? (
                  <a href={track.audius.artistUrl} target="_blank" rel="noreferrer" className="hover:underline">{track.artist_name} · Audius</a>
                ) : track.artist_slug ? (
                  <Link
                    to={`/artist/${track.artist_slug}`}
                    onClick={() => setExpanded(false)}
                    className="hover:text-gray-200 hover:underline"
                  >
                    {track.artist_name ?? track.artist_slug}
                  </Link>
                ) : (
                  'Artista AngelsCloud'
                )}
              </p>
            </div>
            <div className="w-full">
              <Waveform
                peaks={track.waveform_peaks}
                key={track.id} audioUrl={track.audius ? '' : track.audio}
                currentTime={currentTime}
                duration={duration || track.duration || 0}
                onSeek={seek}
                height={84}
                label="Progreso de reproducción"
              />
              <div className="mt-1 flex justify-between text-xs text-gray-400 tabular-nums">
                <span>{formatDuration(currentTime)}</span>
                <span>{formatDuration(duration || track.duration)}</span>
              </div>
            </div>
            <TransportControls large />
            <div className="flex items-center gap-4">
              {track.audius ? <>
                <SaveSong track={track} />
                <a href={track.audius.url} target="_blank" rel="noreferrer" className="text-sm text-cielo-400 hover:underline">Abrir en Audius</a>
              </> : <>
                <LikeButton track={track} />
                <AddToPlaylistButton track={track} />
              </>}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
