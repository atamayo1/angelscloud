import { Shelf, Spotlight } from '@/presentation/components/catalog/Explore'
import { useExplore } from '@/application/hooks/explore'
import { ArrowRight, Layers, Play, Tags, TrendingUp, Wand2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/application/auth-context'
import { useArtists } from '@/application/hooks/artist'
import { useDiscover, useRecentTracks } from '@/application/hooks/catalog'
import { usePlayerStore } from '@/application/player-store'
import { GENRES, formatPlays, genreLabel } from '@/domain/track'
import { TrackCard } from '@/presentation/components/catalog/TrackCard'
import { TrackRow } from '@/presentation/components/catalog/TrackRow'
import { Button } from '@/presentation/components/ui/button'
import { coverGradient, initials } from '@/presentation/lib/cover'
import { cn } from '@/presentation/lib/utils'

function greeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Buenos días'
  if (h < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

function Section({
  title,
  action,
  children,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section>
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function Skeletons() {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4" aria-label="Cargando">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="animate-pulse rounded-2xl border border-ink-700 bg-ink-800/60 p-3">
          <div className="aspect-square rounded-xl bg-ink-700" />
          <div className="mt-3 h-4 w-3/4 rounded bg-ink-700" />
          <div className="mt-2 h-3 w-1/2 rounded bg-ink-700" />
        </div>
      ))}
    </div>
  )
}

const STUDIO_FEATURES = [
  {
    icon: Wand2,
    title: 'Mastering con IA',
    text: 'Preview antes/después con loudness listo para publicar.',
  },
  {
    icon: Layers,
    title: 'Separación de stems',
    text: 'Voz, batería, bajo e instrumental para mezclar y remezclar.',
  },
  {
    icon: Tags,
    title: 'Metadata automática',
    text: 'BPM, tonalidad, LUFS y duración detectados por ti.',
  },
]

export function HomePage() {
  const { status, user } = useAuth()
  const playTrack = usePlayerStore((s) => s.playTrack)
  const trending = useDiscover({ ordering: '-play_count' })
  const newest = useDiscover({ ordering: '-created_at' })
  const recent = useRecentTracks(status === 'auth')
  const artists = useArtists()

  const weekly = useExplore({})
  const lead = weekly.data?.[0]
  const featured = trending.data?.[0]
  const isAuth = status === 'auth'

  return (
    <div className="space-y-12">
      {/* Hero / featured */}
      {featured ? (
        <section
          className={cn(
            'relative overflow-hidden rounded-3xl border border-ink-700 bg-gradient-to-br p-6 sm:p-10',
            coverGradient(featured.title),
          )}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b1020]/85 via-[#0b1020]/35 to-transparent" />
          <div className="relative max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.2em] text-white/80 uppercase">
              {isAuth ? `${greeting()}, ${user?.username ?? ''} · Destacado` : 'Destacado · Music in Heaven'}
            </p>
            <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
              {featured.title}
            </h1>
            <p className="mt-2 text-white/85">
              {featured.artist_name ?? 'Artista AngelsCloud'} · {genreLabel(featured.genre)} ·{' '}
              {formatPlays(featured.play_count)} reproducciones
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => playTrack(featured, trending.data)}
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#0b1020] shadow-lg transition-transform hover:scale-[1.03]"
              >
                <Play className="size-4 fill-current" /> Reproducir
              </button>
              <Link
                to={`/tracks/${featured.id}`}
                className="inline-flex items-center gap-2 rounded-full border border-white/40 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                Ver canción <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </section>
      ) : lead && weekly.data ? (
        <Spotlight track={lead} queue={weekly.data} />
      ) : weekly.isLoading ? (
        <div className="h-64 animate-pulse rounded-3xl bg-ink-800" aria-label="Cargando selección" />
      ) : (
        <section className="rounded-3xl border border-ink-700 bg-gradient-to-br from-cielo-500/25 via-ink-900 to-loto-400/30 p-6 sm:p-12">
          <p className="text-xs font-semibold tracking-[0.2em] text-cielo-400 uppercase">
            {isAuth ? `${greeting()}, ${user?.username ?? ''}` : 'Music in Heaven'}
          </p>
          <h1 className="mt-3 max-w-2xl font-display text-4xl font-bold tracking-tight sm:text-6xl">
            Tu música, en el paraíso.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-gray-400">
            Descubre artistas independientes, escucha al instante y —si creas— sube tu
            canción para salir con master, stems y metadata listos.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to={isAuth ? '/studio' : '/register'}>
              <Button size="lg">
                {isAuth ? 'Abrir el Estudio' : 'Crear cuenta gratis'} <ArrowRight className="size-4" />
              </Button>
            </Link>
            <Link to="/discover">
              <Button size="lg" variant="outline">
                Descubrir música
              </Button>
            </Link>
          </div>
        </section>
      )}

      {/* Seguir escuchando */}
      {isAuth && recent.data && recent.data.length > 0 && (
        <Section title="Seguir escuchando">
          <div className="rounded-2xl border border-ink-700 bg-ink-800/40 p-2">
            {recent.data.slice(0, 5).map((t) => (
              <TrackRow key={t.id} track={t} queue={recent.data} />
            ))}
          </div>
        </Section>
      )}

      {/* Catálogo de la comunidad */}
      {(trending.isLoading || !!trending.data?.length) && <Section
        title="Tendencias en AngelsCloud"
        action={
          <Link to="/discover?ordering=-play_count" className="inline-flex items-center gap-1 text-sm text-cielo-400 hover:underline">
            <TrendingUp className="size-4" /> Ver todo
          </Link>
        }
      >
        {trending.isLoading ? (
          <Skeletons />
        ) : trending.data && trending.data.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {trending.data.slice(0, 4).map((t) => (
              <TrackCard key={t.id} track={t} queue={trending.data} />
            ))}
          </div>
        ) : null}
      </Section>}
      <Shelf title="Tendencias de la semana" query={{}} skip={featured ? undefined : lead?.id} />

      {/* Géneros */}
      <Section title="Explorar por género">
        <div className="flex flex-wrap gap-2">
          {GENRES.map((g) => (
            <Link
              key={g.value}
              to={`/discover?genre=${g.value}`}
              className="rounded-full border border-ink-700 bg-ink-800/60 px-4 py-2 text-sm text-gray-300 transition-colors hover:border-cielo-500 hover:text-white"
            >
              {g.label}
            </Link>
          ))}
        </div>
      </Section>

      <Shelf title="Sonidos latinos" query={{ genre: 'urbano' }} />
      <Shelf title="Artistas por descubrir" query={{ feed: 'underground' }} />

      {/* Nuevas */}
      {newest.data && newest.data.length > 0 && (
        <Section
          title="Lanzamientos recientes"
          action={
            <Link to="/discover" className="text-sm text-cielo-400 hover:underline">
              Explorar catálogo
            </Link>
          }
        >
          <div className="rounded-2xl border border-ink-700 bg-ink-800/40 p-2">
            {newest.data.slice(0, 6).map((t) => (
              <TrackRow key={t.id} track={t} queue={newest.data} />
            ))}
          </div>
        </Section>
      )}

      {/* Estudio IA */}
      <Section title="Estudio con IA">
        <div className="grid gap-4 sm:grid-cols-3">
          {STUDIO_FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-ink-700 bg-ink-800/60 p-6">
              <span className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-cielo-500 to-loto-400 text-[#0b1020]">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-gray-400">{text}</p>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <Link to="/studio">
            <Button>
              Probar el Estudio <ArrowRight className="size-4" />
            </Button>
          </Link>
        </div>
      </Section>

      {/* Artistas */}
      {artists.data && artists.data.length > 0 && (
        <Section title="Artistas independientes">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {artists.data.slice(0, 4).map((a) => (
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
        </Section>
      )}
    </div>
  )
}
