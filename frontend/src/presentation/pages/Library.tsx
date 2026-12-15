import { SavedShelf } from '@/presentation/components/catalog/Explore'
import { Heart, ListMusic, Music2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLikedTracks } from '@/application/hooks/catalog'
import { useSetPublished, useTracks } from '@/application/hooks/library'
import { usePlaylists } from '@/application/hooks/playlists'
import { TrackRow } from '@/presentation/components/catalog/TrackRow'
import { cn } from '@/presentation/lib/utils'

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string
  icon: typeof Music2
  children: React.ReactNode
}) {
  return (
    <section>
      <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-semibold">
        <Icon className="size-5 text-cielo-400" /> {title}
      </h2>
      {children}
    </section>
  )
}

export function LibraryPage() {
  const tracks = useTracks()
  const liked = useLikedTracks(true)
  const playlists = usePlaylists(true)
  const setPublished = useSetPublished()

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Tu biblioteca</h1>
          <p className="mt-1 text-sm text-gray-400">Tu música, tus me gusta y tus playlists.</p>
        </div>
        <Link
          to="/studio"
          className="rounded-full bg-angels-500 px-5 py-2.5 text-sm font-semibold text-[#0b1020] hover:bg-angels-400"
        >
          Subir audio
        </Link>
      </div>

      <SavedShelf />

      <Section title="Tus tracks" icon={Music2}>
        {tracks.isLoading && <p className="text-gray-500">Cargando…</p>}
        {tracks.isError && (
          <p className="text-gray-500">No se pudo cargar tu biblioteca.</p>
        )}
        {tracks.data && tracks.data.length === 0 && (
          <div className="rounded-2xl border border-dashed border-ink-600 p-12 text-center text-gray-500">
            <Music2 className="mx-auto mb-3 size-8" />
            Todavía no tienes tracks. Sube uno desde el Estudio.
          </div>
        )}
        {tracks.data && tracks.data.length > 0 && (
          <div className="rounded-2xl border border-ink-700 bg-ink-800/40 p-2">
            {tracks.data.map((t) => (
              <div key={t.id} className="border-b border-ink-700/60 last:border-0">
                <TrackRow track={t} queue={tracks.data} />
                <div className="flex flex-wrap items-center gap-3 px-3 pb-2.5 pl-14 text-xs text-gray-500">
                  <span>
                    {t.status}
                    {t.bpm ? ` · ${Math.round(t.bpm)} BPM` : ''}
                    {t.musical_key ? ` · ${t.musical_key}` : ''}
                    {t.lufs != null ? ` · ${t.lufs.toFixed(1)} LUFS` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPublished.mutate({ id: t.id, isPublic: !t.is_public })}
                    disabled={setPublished.isPending && setPublished.variables?.id === t.id}
                    className={cn(
                      'rounded-full px-2.5 py-1 font-medium',
                      t.is_public
                        ? 'text-emerald-400 hover:underline'
                        : 'text-cielo-400 hover:underline',
                    )}
                  >
                    {t.is_public ? 'Ocultar (privada)' : 'Publicar'}
                  </button>
                  {t.is_public && t.artist_slug && (
                    <Link to={`/artist/${t.artist_slug}`} className="text-cielo-400 hover:underline">
                      Ver página pública
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Me gusta" icon={Heart}>
        {liked.isLoading && <p className="text-gray-500">Cargando…</p>}
        {liked.data && liked.data.length === 0 && (
          <p className="rounded-2xl border border-dashed border-ink-600 p-8 text-center text-sm text-gray-500">
            Pulsa el corazón en cualquier canción para guardarla aquí.
          </p>
        )}
        {liked.data && liked.data.length > 0 && (
          <div className="rounded-2xl border border-ink-700 bg-ink-800/40 p-2">
            {liked.data.map((t) => (
              <TrackRow key={t.id} track={t} queue={liked.data} />
            ))}
          </div>
        )}
      </Section>

      <Section title="Tus playlists" icon={ListMusic}>
        {playlists.isLoading && <p className="text-gray-500">Cargando…</p>}
        {playlists.data && playlists.data.length === 0 && (
          <p className="rounded-2xl border border-dashed border-ink-600 p-8 text-center text-sm text-gray-500">
            Aún no tienes playlists.{' '}
            <Link to="/playlists" className="text-cielo-400 hover:underline">
              Crea la primera
            </Link>
          </p>
        )}
        {playlists.data && playlists.data.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {playlists.data.map((p) => (
              <Link
                key={p.id}
                to={`/playlists/${p.id}`}
                className="rounded-full border border-ink-700 bg-ink-800/60 px-4 py-2 text-sm text-gray-300 hover:border-cielo-500 hover:text-white"
              >
                {p.title} · {p.track_count}
              </Link>
            ))}
          </div>
        )}
      </Section>
    </div>
  )
}
