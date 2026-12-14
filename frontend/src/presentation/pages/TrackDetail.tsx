import { CalendarDays, Gauge, Heart, KeyRound, Music2, Play, Users } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useDiscover, useTrackDetail } from '@/application/hooks/catalog'
import { usePlayerStore } from '@/application/player-store'
import { formatDuration, formatPlays, genreLabel } from '@/domain/track'
import { AddToPlaylistButton, LikeButton } from '@/presentation/components/catalog/actions'
import { TrackRow } from '@/presentation/components/catalog/TrackRow'
import { Waveform } from '@/presentation/components/player/Waveform'
import { Button } from '@/presentation/components/ui/button'
import { coverGradient, initials } from '@/presentation/lib/cover'
import { cn } from '@/presentation/lib/utils'

export function TrackDetailPage() {
  const { id } = useParams()
  const trackId = Number(id)
  const track = useTrackDetail(trackId)
  const related = useDiscover(
    track.data ? { genre: track.data.genre, ordering: '-play_count' } : {},
  )

  const current = usePlayerStore((s) => s.queue[s.index])
  const currentTime = usePlayerStore((s) => s.currentTime)
  const duration = usePlayerStore((s) => s.duration)
  const playTrack = usePlayerStore((s) => s.playTrack)
  const seek = usePlayerStore((s) => s.seek)
  const togglePlay = usePlayerStore((s) => s.togglePlay)

  if (track.isLoading) return <p className="text-gray-500">Cargando canción…</p>

  if (track.isError || !track.data) {
    return (
      <div className="rounded-2xl border border-dashed border-ink-600 p-12 text-center text-gray-500">
        <Music2 className="mx-auto mb-3 size-8" />
        No encontramos esta canción o aún no es pública.
      </div>
    )
  }

  const t = track.data
  const isCurrent = current?.id === t.id
  const relatedTracks = (related.data ?? []).filter((x) => x.id !== t.id).slice(0, 6)
  const playContext = [t, ...relatedTracks]

  const handleSeek = (seconds: number) => {
    if (isCurrent) {
      seek(seconds)
    } else {
      playTrack(t, playContext)
      seek(seconds)
    }
  }

  const meta: { icon: typeof Music2; label: string; value: string }[] = [
    { icon: Music2, label: 'Género', value: genreLabel(t.genre) },
    { icon: Gauge, label: 'BPM', value: t.bpm ? String(Math.round(t.bpm)) : '—' },
    { icon: KeyRound, label: 'Tonalidad', value: t.musical_key || '—' },
    { icon: Users, label: 'Reproducciones', value: formatPlays(t.play_count) },
    { icon: Heart, label: 'Me gusta', value: String(t.likes_count) },
    {
      icon: CalendarDays,
      label: 'Publicación',
      value: new Date(t.created_at).toLocaleDateString('es-CO', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
    },
  ]

  return (
    <div className="space-y-8">
      <section
        className={cn(
          'relative overflow-hidden rounded-3xl border border-ink-700 bg-gradient-to-br p-6 sm:p-8',
          coverGradient(t.title),
        )}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b1020]/90 via-[#0b1020]/40 to-transparent" />
        <div className="relative flex flex-wrap items-end gap-5">
          <div className="grid size-36 shrink-0 place-items-center rounded-2xl bg-white/15 font-display text-5xl font-bold text-white backdrop-blur-sm sm:size-44">
            {initials(t.title)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold tracking-[0.2em] text-white/75 uppercase">
              {genreLabel(t.genre)} · {formatDuration(t.duration)}
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
              {t.title}
            </h1>
            <p className="mt-2 text-white/85">
              {t.artist_slug ? (
                <Link to={`/artist/${t.artist_slug}`} className="font-medium hover:underline">
                  {t.artist_name ?? t.artist_slug}
                </Link>
              ) : (
                'Artista AngelsCloud'
              )}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                onClick={() => (isCurrent ? togglePlay() : playTrack(t, playContext))}
                className="rounded-full"
              >
                <Play className="size-4 fill-current" /> Reproducir
              </Button>
              <span className="inline-flex items-center gap-1 rounded-full bg-black/30 px-2 py-1 backdrop-blur-sm">
                <LikeButton track={t} />
              </span>
              <span className="inline-flex items-center rounded-full bg-black/30 px-1 py-1 backdrop-blur-sm">
                <AddToPlaylistButton track={t} />
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-ink-700 bg-ink-800/50 p-5">
        <Waveform
          peaks={t.waveform_peaks}
          audioUrl={t.audio}
          currentTime={isCurrent ? currentTime : 0}
          duration={isCurrent ? duration || t.duration || 0 : t.duration || 0}
          onSeek={handleSeek}
          height={92}
          label={`Onda de ${t.title}`}
        />
        <div className="mt-1 flex justify-between text-xs text-gray-500 tabular-nums">
          <span>{formatDuration(isCurrent ? currentTime : 0)}</span>
          <span>{formatDuration(t.duration)}</span>
        </div>
        {t.description && <p className="mt-4 max-w-2xl text-sm leading-relaxed text-gray-400">{t.description}</p>}
      </section>

      <section>
        <h2 className="mb-4 font-display text-xl font-semibold">Detalles</h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {meta.map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-xl border border-ink-700 bg-ink-800/50 px-4 py-3">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-gray-500 uppercase">
                <Icon className="size-3.5" /> {label}
              </dt>
              <dd className="mt-1 text-sm font-medium text-gray-200">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {relatedTracks.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-xl font-semibold">
            A continuación · {genreLabel(t.genre)}
          </h2>
          <div className="rounded-2xl border border-ink-700 bg-ink-800/40 p-2">
            {relatedTracks.map((x) => (
              <TrackRow key={x.id} track={x} queue={playContext} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
