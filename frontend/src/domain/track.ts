export interface DiscoveryQuery {
  feed?: 'weekly' | 'underground'
  genre?: string
  q?: string
  ids?: string[]
}

export interface Track {
  // Los IDs del catálogo externo ocupan el espacio negativo del reproductor.
  audius?: { id: string; url: string; image?: string; artistUrl: string }
  id: number
  title: string
  /** URL directa y reproducible (absoluta o resuelta contra la API). */
  audio: string
  duration: number | null
  bpm: number | null
  musical_key: string
  lufs: number | null
  genre: string
  description: string
  play_count: number
  likes_count: number
  liked_by_me: boolean
  /** Picos precomputados del backend (0..1); vacío si aún no se calculan. */
  waveform_peaks: number[]
  status: string
  is_public: boolean
  artist_slug: string | null
  artist_name: string | null
  created_at: string
}

export interface TrackQuery {
  scope?: 'mine'
  q?: string
  genre?: string
  ordering?: '-play_count' | '-created_at' | 'created_at' | 'play_count'
}

export const GENRES: { value: string; label: string }[] = [
  { value: 'reggaeton', label: 'Reggaetón' },
  { value: 'dancehall', label: 'Dancehall' },
  { value: 'urbano', label: 'Latin Urban' },
  { value: 'afro_house', label: 'Afro House' },
  { value: 'tech_house', label: 'Tech House' },
  { value: 'afrobeat', label: 'Afrobeat' },
  { value: 'electronica', label: 'Electrónica' },
  { value: 'hiphop', label: 'Hip Hop' },
  { value: 'rnb', label: 'R&B' },
  { value: 'pop', label: 'Pop' },
]

export function genreLabel(value: string): string {
  return GENRES.find((g) => g.value === value)?.label ?? value
}

export function formatDuration(seconds: number | null): string {
  if (seconds == null || !Number.isFinite(seconds)) return '—'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

export function formatPlays(count: number): string {
  if (count >= 1000) return `${(count / 1000).toFixed(1).replace(/\.0$/, '')} mil`
  return String(count)
}
