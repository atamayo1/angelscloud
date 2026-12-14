export interface Track {
  id: number
  title: string
  audio: string
  duration: number | null
  bpm: number | null
  musical_key: string
  lufs: number | null
  status: string
  is_public: boolean
  artist_slug: string | null
  created_at: string
}
