import { Check, Heart, ListPlus, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/application/auth-context'
import { useToggleLike } from '@/application/hooks/catalog'
import { useAddToPlaylist, usePlaylists } from '@/application/hooks/playlists'
import type { Track } from '@/domain/track'
import { cn } from '@/presentation/lib/utils'

export function LikeButton({
  track,
  showCount = true,
}: {
  track: Track
  showCount?: boolean
}) {
  const { status } = useAuth()
  const navigate = useNavigate()
  const toggleLike = useToggleLike()
  const liked = track.liked_by_me

  return (
    <button
      type="button"
      aria-pressed={liked}
      aria-label={liked ? 'Quitar me gusta' : 'Me gusta'}
      title={liked ? 'Quitar me gusta' : 'Me gusta'}
      disabled={toggleLike.isPending}
      onClick={(e) => {
        e.stopPropagation()
        if (status !== 'auth') {
          navigate('/login')
          return
        }
        toggleLike.mutate(track.id)
      }}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs transition-colors',
        liked
          ? 'text-loto-400'
          : 'text-gray-400 hover:bg-ink-800 hover:text-gray-200',
        toggleLike.isPending && 'opacity-60',
      )}
    >
      <Heart className={cn('size-4', liked && 'fill-current')} />
      {showCount && <span>{track.likes_count}</span>}
    </button>
  )
}

export function AddToPlaylistButton({ track }: { track: Track }) {
  const { status } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [addedId, setAddedId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const playlists = usePlaylists(open && status === 'auth')
  const addToPlaylist = useAddToPlaylist()

  useEffect(() => {
    if (!addedId) return
    const t = window.setTimeout(() => setAddedId(null), 2200)
    return () => window.clearTimeout(t)
  }, [addedId])

  const handleAdd = (playlistId: number) => {
    setError(null)
    addToPlaylist.mutate(
      { playlistId, trackId: track.id },
      {
        onSuccess: () => {
          setAddedId(playlistId)
          setOpen(false)
        },
        onError: (err) =>
          setError(err instanceof Error ? err.message : 'No se pudo añadir.'),
      },
    )
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Añadir a playlist"
        title="Añadir a playlist"
        onClick={(e) => {
          e.stopPropagation()
          if (status !== 'auth') {
            navigate('/login')
            return
          }
          setOpen((v) => !v)
        }}
        className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-gray-400 transition-colors hover:bg-ink-800 hover:text-gray-200"
      >
        {addedId ? (
          <Check className="size-4 text-emerald-400" />
        ) : (
          <ListPlus className="size-4" />
        )}
      </button>
      {open && (
        <>
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            className="fixed inset-0 z-30 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 z-40 mt-1 w-56 rounded-xl border border-ink-700 bg-ink-800 p-2 shadow-2xl">
            <p className="px-2 py-1 text-[11px] font-semibold tracking-wide text-gray-500 uppercase">
              Añadir a playlist
            </p>
            {playlists.isLoading && (
              <p className="px-2 py-2 text-sm text-gray-400">
                <Loader2 className="mr-2 inline size-4 animate-spin" />
                Cargando…
              </p>
            )}
            {playlists.data?.length === 0 && (
              <p className="px-2 py-2 text-sm text-gray-400">
                Todavía no tienes playlists.
              </p>
            )}
            <ul className="max-h-48 overflow-auto">
              {playlists.data?.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    disabled={addToPlaylist.isPending}
                    onClick={() => handleAdd(p.id)}
                    className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-sm text-gray-200 hover:bg-ink-700"
                  >
                    <span className="truncate">{p.title}</span>
                    {addedId === p.id && <Check className="size-4 text-emerald-400" />}
                  </button>
                </li>
              ))}
            </ul>
            {error && <p className="px-2 py-1 text-xs text-[#ff7085]">{error}</p>}
            <button
              type="button"
              onClick={() => navigate('/playlists')}
              className="mt-1 w-full rounded-lg px-2 py-1.5 text-left text-xs font-medium text-cielo-400 hover:bg-ink-700"
            >
              + Nueva playlist
            </button>
          </div>
        </>
      )}
    </div>
  )
}
