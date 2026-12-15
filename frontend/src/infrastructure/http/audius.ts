import type { DiscoveryQuery, Track } from '@/domain/track'

const base = 'https://api.audius.co/v1/tracks'
const genres: Record<string, string> = {
  urbano: 'Latin', electronica: 'Electronic', hiphop: 'Hip-Hop/Rap', rnb: 'R&B/Soul', pop: 'Pop',
}
const tags: Record<string, string> = {
  reggaeton: 'reggaeton', dancehall: 'dancehall', afro_house: 'afro house',
  tech_house: 'tech house', afrobeat: 'afrobeat',
}

export function discoveryUrl({ feed, genre = '', q = '', ids }: DiscoveryQuery) {
  const url = new URL(base)
  if (ids) {
    for (const id of ids) url.searchParams.append('id', id)
    return url
  }
  const term = [q.trim(), Object.hasOwn(tags, genre) && tags[genre]].filter(Boolean).join(' ')
  if (term) {
    url.pathname += '/search'
    url.searchParams.set('query', term.slice(0, 150))
    if (!q) url.searchParams.set('sort_method', 'popular')
  } else {
    url.pathname += feed === 'underground' ? '/trending/underground' : '/trending'
    if (feed !== 'underground') url.searchParams.set('time', 'week')
  }
  if (Object.hasOwn(genres, genre)) url.searchParams.set('genre', genres[genre])
  url.searchParams.set('limit', '24')
  return url
}

type Item = {
  track_id: number
  id: string
  title: string
  user?: { name?: string; handle?: string }
  artwork?: { '480x480'?: string }
  genre: string
  duration: number
  permalink: string
  play_count: number
  release_date: string
  is_unlisted: boolean
  is_delete: boolean
  is_available: boolean
  is_streamable: boolean
  is_stream_gated: boolean
  allowed_api_keys?: string[]
  access?: { stream?: boolean }
}

export function publicTrack(t: Item): Track | null {
  if (!t || t.is_available !== true || t.is_streamable !== true || t.access?.stream !== true ||
    t.is_stream_gated !== false || t.is_unlisted !== false || t.is_delete !== false ||
    t.allowed_api_keys?.length || !Number.isSafeInteger(t.track_id) || t.track_id <= 0 ||
    typeof t.id !== 'string' || !/^[a-zA-Z0-9]+$/.test(t.id) ||
    typeof t.title !== 'string' || !t.title.trim() || typeof t.user?.name !== 'string' ||
    !t.user.handle || typeof t.permalink !== 'string' || !/^\/[^/\\]+\/[^/\\]/.test(t.permalink)
  ) return null
  const cover = t.artwork?.['480x480']
  const image = typeof cover === 'string' && /^https:\/\/[a-z\d.-]+\/content\//i.test(cover)
    ? cover : undefined
  return {
    id: -t.track_id,
    audius: {
      id: t.id, url: 'https://audius.co' + t.permalink, image,
      artistUrl: 'https://audius.co/' + encodeURIComponent(t.user.handle),
    },
    title: t.title, artist_name: t.user.name, artist_slug: null,
    audio: base + '/' + t.id + '/stream', duration: t.duration,
    genre: t.genre, play_count: t.play_count ?? 0, created_at: t.release_date,
    bpm: null, musical_key: '', lufs: null, description: '', likes_count: 0,
    liked_by_me: false, waveform_peaks: [], is_public: true, status: 'ready',
  }
}

// No usar el cliente de Django: su interceptor adjunta el JWT de AngelsCloud.
export async function exploreAudius(query: DiscoveryQuery, signal: AbortSignal) {
  if (query.ids?.length === 0) return []
  const response = await fetch(discoveryUrl(query), {
    signal: AbortSignal.any([signal, AbortSignal.timeout(10500)]),
    credentials: 'omit', referrerPolicy: 'no-referrer',
  })
  if (!response.ok) throw new Error('Audius no disponible')
  const { data } = await response.json()
  if (!Array.isArray(data)) throw new Error('Respuesta de catálogo inválida')
  const entries = new Map<string, Track>()
  for (const item of data) {
    const track = publicTrack(item)
    if (track?.audius) entries.set(track.audius.id, track)
  }
  return query.ids ? query.ids.flatMap((id) => entries.get(id) ?? []) : [...entries.values()]
}
