import type { Track } from './track'

export interface Playlist {
  id: number
  user: number
  title: string
  description: string
  is_public: boolean
  track_count: number
  created_at: string
}

export interface PlaylistDetail extends Playlist {
  tracks: Track[]
}

export interface NewPlaylist {
  title: string
  description?: string
  is_public?: boolean
}
