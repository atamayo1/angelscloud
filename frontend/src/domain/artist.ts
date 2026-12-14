import type { Track } from './track'

export interface ArtistProfile {
  id: number
  name: string
  slug: string
  bio: string
  created_at: string
}

export interface PublicArtist extends ArtistProfile {
  tracks: Track[]
}
