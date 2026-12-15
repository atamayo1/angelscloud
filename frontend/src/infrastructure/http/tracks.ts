import { exploreAudius } from './audius'
import type { TrackRepository } from '@/application/ports'
import type { Track, TrackQuery } from '@/domain/track'
import { API_URL, type HttpClient } from './client'
import { toAppError } from './errors'
import { unwrap, type Paginated } from './pagination'

export interface RawTrack extends Omit<Track, 'audio'> {
  audio: string
}

function absoluteAudio(url: string): string {
  if (!url) return url
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `${API_URL}${url.startsWith('/') ? '' : '/'}${url}`
}

export function mapTrack(raw: RawTrack): Track {
  return { ...raw, audio: absoluteAudio(raw.audio) }
}

interface LikeResult {
  liked: boolean
  likes_count: number
}

export function createTrackApi(http: HttpClient): TrackRepository {
  return {
    explore: exploreAudius,
    async list(query?: TrackQuery) {
      try {
        const { data } = await http.get<Paginated<RawTrack> | RawTrack[]>(
          '/api/tracks/',
          { params: query },
        )
        return unwrap(data).map(mapTrack)
      } catch (error) {
        throw toAppError(error, 'No se pudo cargar el catálogo.')
      }
    },

    async get(id: number) {
      try {
        const { data } = await http.get<RawTrack>(`/api/tracks/${id}/`)
        return mapTrack(data)
      } catch (error) {
        throw toAppError(error, 'No se pudo cargar la canción.')
      }
    },

    async setPublished(id: number, isPublic: boolean) {
      try {
        const { data } = await http.patch<RawTrack>(`/api/tracks/${id}/`, {
          is_public: isPublic,
        })
        return mapTrack(data)
      } catch (error) {
        throw toAppError(error, 'No se pudo actualizar la publicación.')
      }
    },

    async toggleLike(id: number) {
      try {
        const { data } = await http.post<LikeResult>(`/api/tracks/${id}/like/`)
        return { liked: data.liked, likesCount: data.likes_count }
      } catch (error) {
        throw toAppError(error, 'No se pudo marcar me gusta.')
      }
    },

    async registerPlay(id: number) {
      try {
        const { data } = await http.post<{ play_count: number }>(
          `/api/tracks/${id}/play/`,
        )
        return data.play_count
      } catch (error) {
        throw toAppError(error, 'No se pudo registrar la reproducción.')
      }
    },

    async liked() {
      try {
        const { data } = await http.get<RawTrack[]>('/api/tracks/liked/')
        return data.map(mapTrack)
      } catch (error) {
        throw toAppError(error, 'No se pudieron cargar tus me gusta.')
      }
    },

    async recent() {
      try {
        const { data } = await http.get<RawTrack[]>('/api/tracks/recently-played/')
        return data.map(mapTrack)
      } catch (error) {
        throw toAppError(error, 'No se pudo cargar tu actividad reciente.')
      }
    },
  }
}
