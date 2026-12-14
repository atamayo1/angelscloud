import { ListMusic, Lock, Globe } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCreatePlaylist, usePlaylists } from '@/application/hooks/playlists'
import { Button } from '@/presentation/components/ui/button'
import { coverGradient, initials } from '@/presentation/lib/cover'
import { cn } from '@/presentation/lib/utils'

export function PlaylistsPage() {
  const playlists = usePlaylists(true)
  const createPlaylist = useCreatePlaylist()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isPublic, setIsPublic] = useState(false)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    createPlaylist.mutate(
      { title: title.trim(), description: description.trim(), is_public: isPublic },
      {
        onSuccess: (p) => navigate(`/playlists/${p.id}`),
      },
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Tus playlists</h1>
        <p className="mt-1 text-sm text-gray-400">Crea colecciones y ármalas desde cualquier canción.</p>
      </div>

      <form
        onSubmit={submit}
        className="grid gap-3 rounded-2xl border border-ink-700 bg-ink-800/50 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <label className="block">
          <span className="mb-1 block text-xs font-semibold tracking-wide text-gray-500 uppercase">Nombre</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={200}
            placeholder="Mi playlist paradise"
            className="h-11 w-full rounded-xl border border-ink-700 bg-ink-900 px-3 text-sm text-gray-200 placeholder:text-gray-500 focus:border-cielo-500 focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold tracking-wide text-gray-500 uppercase">Descripción (opcional)</span>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Para tardes de estudio…"
            className="h-11 w-full rounded-xl border border-ink-700 bg-ink-900 px-3 text-sm text-gray-200 placeholder:text-gray-500 focus:border-cielo-500 focus:outline-none"
          />
        </label>
        <div className="flex items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-300">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="size-4 accent-[#61b4f4]"
            />
            Pública
          </label>
          <Button type="submit" disabled={createPlaylist.isPending}>
            {createPlaylist.isPending ? 'Creando…' : 'Crear'}
          </Button>
        </div>
        {createPlaylist.isError && (
          <p className="text-sm text-[#ff7085] sm:col-span-3">
            {createPlaylist.error instanceof Error
              ? createPlaylist.error.message
              : 'No se pudo crear la playlist.'}
          </p>
        )}
      </form>

      {playlists.isLoading && <p className="text-gray-500">Cargando playlists…</p>}
      {playlists.isError && <p className="text-gray-500">No se pudieron cargar tus playlists.</p>}
      {playlists.data && playlists.data.length === 0 && (
        <div className="rounded-2xl border border-dashed border-ink-600 p-12 text-center text-gray-500">
          <ListMusic className="mx-auto mb-3 size-8" />
          Todavía no tienes playlists. Crea la primera arriba.
        </div>
      )}

      {playlists.data && playlists.data.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {playlists.data.map((p) => (
            <Link
              key={p.id}
              to={`/playlists/${p.id}`}
              className="group rounded-2xl border border-ink-700 bg-ink-800/60 p-4 transition-colors hover:border-cielo-500/60"
            >
              <div
                className={cn(
                  'grid aspect-[16/9] place-items-center rounded-xl bg-gradient-to-br font-display text-4xl font-bold text-white',
                  coverGradient(p.title),
                )}
              >
                {initials(p.title)}
              </div>
              <h2 className="mt-3 truncate font-display text-lg font-semibold group-hover:underline">
                {p.title}
              </h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-500">
                {p.is_public ? <Globe className="size-3.5" /> : <Lock className="size-3.5" />}
                {p.is_public ? 'Pública' : 'Privada'} · {p.track_count} canción{p.track_count === 1 ? '' : 'es'}
              </p>
              {p.description && <p className="mt-1 line-clamp-2 text-sm text-gray-400">{p.description}</p>}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
