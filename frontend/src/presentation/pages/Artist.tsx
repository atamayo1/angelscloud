import { UserRound } from 'lucide-react'
import { useParams } from 'react-router-dom'

export function ArtistPage() {
  const { slug } = useParams()

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <span className="grid size-20 place-items-center rounded-full bg-angels-600/20 text-angels-300">
          <UserRound className="size-9" />
        </span>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight capitalize">
            {slug?.replace(/-/g, ' ')}
          </h1>
          <p className="text-gray-400">Artista en AngelsCloud</p>
        </div>
      </div>
      <div className="rounded-2xl border border-dashed border-ink-600 p-12 text-center text-gray-500">
        La página pública del artista (tracks, playlists) llega en la Fase 4.
      </div>
    </div>
  )
}
