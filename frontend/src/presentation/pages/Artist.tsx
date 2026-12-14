import { Check, Copy, Music2, UserRound } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { usePublicArtist } from '@/application/hooks/artist'
import { useDocumentMeta } from '@/presentation/lib/meta'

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

  const { name, bio, tracks } = artist.data

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid size-20 place-items-center rounded-full bg-angels-600/20 text-2xl font-semibold text-angels-300">
          {name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold tracking-tight">{name}</h1>
          <p className="mt-1 max-w-xl text-gray-400">
            {bio || 'Artista en AngelsCloud.'}
          </p>
        </div>
        <button
          type="button"
          onClick={copyLink}
          className="ml-auto inline-flex items-center gap-2 rounded-lg border border-ink-700 px-3 py-1.5 text-sm text-gray-300 hover:border-angels-500"
        >
          {copied ? (
            <Check className="size-4 text-emerald-300" />
          ) : (
            <Copy className="size-4" />
          )}
          {copied ? 'Copiado' : 'Compartir'}
        </button>
      </div>

      <div className="rounded-2xl border border-ink-700 bg-ink-800/50 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium">Tracks publicados</h2>
          <span className="text-xs text-gray-500">
            {tracks.length} track{tracks.length === 1 ? '' : 's'}
          </span>
        </div>

        {tracks.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-ink-600 p-10 text-center text-gray-500">
            <Music2 className="mx-auto mb-3 size-8" />
            Este artista todavía no ha publicado tracks.
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {tracks.map((track) => {
              const meta = [
                track.bpm ? `${Math.round(track.bpm)} BPM` : null,
                track.musical_key || null,
                track.lufs != null ? `${track.lufs.toFixed(1)} LUFS` : null,
              ].filter(Boolean)

              return (
                <li
                  key={track.id}
                  className="rounded-xl border border-ink-700 px-4 py-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{track.title}</p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {meta.length > 0 ? meta.join(' · ') : 'Sin metadata'}
                      </p>
                    </div>
                    <audio
                      controls
                      src={track.audio}
                      className="h-9 w-full max-w-xs"
                      preload="none"
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
