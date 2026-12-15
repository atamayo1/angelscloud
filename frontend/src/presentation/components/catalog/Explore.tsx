import { Bookmark, ChevronLeft, ChevronRight, ExternalLink, Pause, Play } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/application/auth-context'
import { useExplore, useSavedSongs } from '@/application/hooks/explore'
import { usePlayerStore } from '@/application/player-store'
import { formatDuration, formatPlays, type DiscoveryQuery, type Track } from '@/domain/track'
import { coverGradient, initials } from '@/presentation/lib/cover'
import { cn } from '@/presentation/lib/utils'

export function Artwork({ track, eager = false }: { track: Track; eager?: boolean }) {
  const src = track.audius?.image
  return <>
    {initials(track.title)}
    {src && <img key={src} src={src} loading={eager ? 'eager' : 'lazy'} alt=""
      referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover"
      onError={e => { e.currentTarget.hidden = true }} />}
  </>
}

export function SaveSong({ track }: { track: Track }) {
  const { user } = useAuth()
  const { ids, toggle } = useSavedSongs()
  const id = track.audius?.id
  if (!id) return null
  const saved = ids.includes(id)
  const label = saved ? 'Quitar de la biblioteca de este navegador' : 'Guardar en la biblioteca de este navegador'
  const icon = <Bookmark className={cn('size-5', saved && 'fill-current text-cielo-400')} />
  const style = 'grid size-9 shrink-0 place-items-center rounded-full hover:text-cielo-400'
  return user ? (
    <button type="button" className={style} title={label} aria-label={label + ' · ' + track.title}
      aria-pressed={saved} onClick={() => toggle(id)}>{icon}</button>
  ) : (
    <Link className={style} to="/login" title="Inicia sesión para guardar" aria-label="Inicia sesión para guardar">{icon}</Link>
  )
}

function usePlayback(track: Track, queue: Track[]) {
  const active = usePlayerStore(s => s.queue[s.index]?.id === track.id)
  const playing = usePlayerStore(s => s.isPlaying && s.queue[s.index]?.id === track.id)
  const play = usePlayerStore(s => s.playTrack)
  const toggle = usePlayerStore(s => s.togglePlay)
  return {
    active, playing, Icon: playing ? Pause : Play,
    label: playing ? 'Pausar' : 'Reproducir',
    start: () => active ? toggle() : play(track, queue),
  }
}

export function Spotlight({ track, queue }: { track: Track; queue: Track[] }) {
  const { Icon, label, start } = usePlayback(track, queue)
  return (
    <section className="relative isolate overflow-hidden rounded-3xl border border-ink-700 bg-ink-900">
      {track.audius?.image && <img src={track.audius.image} alt="" referrerPolicy="no-referrer"
        className="absolute inset-0 -z-20 size-full scale-125 object-cover opacity-60 blur-2xl" />}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-ink-900 via-ink-900/70 to-loto-500/10" />
      <div className="relative flex items-center justify-between gap-3 px-5 py-7 sm:px-10 sm:py-9">
        <div className="min-w-0 space-y-3">
          <p className="text-[11px] font-bold tracking-[0.17em] text-cielo-400 uppercase">En rotación · Audius</p>
          <h1 className="line-clamp-2 font-display text-2xl font-bold tracking-tight wrap-anywhere sm:text-5xl">{track.title}</h1>
          <p className="truncate text-sm text-gray-200 sm:text-base">{track.artist_name} · {track.genre}</p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button type="button" onClick={start} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-(--ac-midnight) hover:bg-angels-100">
              <Icon className="size-4 fill-current" /> {label}
            </button>
            <Link to="/discover" className="hidden text-sm font-medium hover:underline sm:block">Explorar música</Link>
          </div>
        </div>
        <div className="relative grid aspect-square w-[32%] max-w-56 shrink-0 place-items-center overflow-hidden rounded-xl bg-ink-800 text-4xl shadow-2xl sm:rounded-2xl">
          <Artwork track={track} eager />
        </div>
      </div>
    </section>
  )
}

function SongTile({ track, queue }: { track: Track; queue: Track[] }) {
  const { active, playing, Icon, label, start } = usePlayback(track, queue)
  if (!track.audius) return null
  return (
    <article className="group min-w-0">
      <button type="button" onClick={start} aria-label={label + ' ' + track.title + ' · ' + track.artist_name}
        className={cn('relative grid aspect-square w-full place-items-center overflow-hidden rounded-2xl bg-gradient-to-br text-3xl font-bold text-white',
          coverGradient(track.title), active && 'ring-2 ring-cielo-400 ring-inset')}>
        <Artwork track={track} />
        <span className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
        <span className={cn('absolute bottom-3 left-3 grid size-10 place-items-center rounded-full bg-white text-(--ac-midnight) shadow-md transition-transform group-hover:scale-110',playing && 'bg-cielo-400')}>
          <Icon className="size-4 fill-current" />
        </span>
        <span className="absolute right-3 bottom-3 text-xs font-semibold text-white tabular-nums">{formatDuration(track.duration)}</span>
      </button>
      <div className="mt-2 flex items-start gap-1">
        <div className="min-w-0 flex-1">
          <button type="button" className={cn('block w-full truncate text-left text-sm font-semibold hover:underline',active && 'text-cielo-400')} title={track.title} onClick={start}>{track.title}</button>
          <a href={track.audius.artistUrl} target="_blank" rel="noreferrer" className="block truncate text-sm text-gray-400 hover:underline">{track.artist_name}</a>
        </div>
        <SaveSong track={track} />
      </div>
      <a href={track.audius.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex max-w-full items-center gap-1 text-xs text-gray-400 hover:text-cielo-400">
        Audius <ExternalLink className="size-3 shrink-0" /> · <span className="truncate">{track.genre}</span>
        <span className="shrink-0" title="Reproducciones">· ▶ {formatPlays(track.play_count)}</span>
      </a>
    </article>
  )
}

export function Shelf({ title, query, grid = false, skip, saved = false }: {
  title: string; query: DiscoveryQuery; grid?: boolean; skip?: number; saved?: boolean
}) {
  const row = useRef<HTMLDivElement>(null)
  const list = useExplore(query)
  const songs = list.data?.filter(t => t.id !== skip) ?? []
  const scroll = (dir: number) => {
    const el = row.current
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' })
  }
  return (
    <section aria-label={title} className="min-w-0 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
        {!grid && songs.length > 1 && <div className="flex shrink-0 gap-2">
          {[-1, 1].map(dir => <button type="button" key={dir} onClick={() => scroll(dir)}
            className="grid size-9 place-items-center rounded-full border border-ink-700 hover:border-cielo-400"
            aria-label={(dir < 0 ? 'Anteriores en ' : 'Más en ') + title}>
            {dir < 0 ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
          </button>)}
        </div>}
      </div>
      {list.isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4" aria-label="Cargando música de Audius">
          {[1,2,3,4].map(i => <div key={i} className="aspect-square animate-pulse rounded-2xl bg-ink-700" />)}
        </div>
      ) : songs.length === 0 ? (
        <div className="rounded-xl border border-ink-700 p-5 text-sm text-gray-400">
          {list.isError ? <>Audius no está disponible. <button type="button" className="text-cielo-400 underline" onClick={() => void list.refetch()}>Reintentar</button></> :
            saved ? 'Estas canciones ya no están disponibles en Audius.' : 'Sin coincidencias en Audius. Prueba con otro género o artista.'}
        </div>
      ) : (
        <div key={JSON.stringify(query)} ref={row} className={grid ? 'grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 xl:grid-cols-5' :
          'grid snap-x snap-mandatory auto-cols-[44%] grid-flow-col gap-4 overflow-x-auto pb-2 [scrollbar-width:none] sm:auto-cols-[29%] md:auto-cols-[22%] xl:auto-cols-[18%]'}>
          {songs.map(t => <div className="min-w-0 snap-start" key={t.id}><SongTile track={t} queue={songs} /></div>)}
        </div>
      )}
    </section>
  )
}

export function SavedShelf() {
  const { ids } = useSavedSongs()
  const [page, setPage] = useState(0)
  if (!ids.length) return null
  const start = Math.min(page * 20, Math.floor((ids.length - 1) / 20) * 20)
  return <div className="space-y-3">
    <Shelf title="Guardadas en este navegador" query={{ ids: ids.slice(start, start + 20) }} saved />
    {ids.length > 20 && <div className="flex gap-5 text-sm text-cielo-400">
      <button disabled={!start} onClick={() => setPage(start / 20 - 1)}>Anteriores</button>
      <button disabled={start + 20 >= ids.length} onClick={() => setPage(start / 20 + 1)}>Siguientes</button>
    </div>}
  </div>
}
