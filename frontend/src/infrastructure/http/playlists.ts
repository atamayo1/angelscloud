import type { PlaylistRepository } from '@/application/ports'
import type { Playlist, PlaylistDetail } from '@/domain/playlist'
import type { HttpClient } from './client'
import { toAppError } from './errors'
import { unwrap, type Paginated } from './pagination'
import { mapTrack, type RawTrack } from './tracks'

interface RawPlaylistDetail extends Playlist {
  tracks: RawTrack[]
}

function mapDetail(data: RawPlaylistDetail): PlaylistDetail {
  const { tracks, ...playlist } = data
  return { ...playlist, tracks: tracks.map(mapTrack) }
}

export function createPlaylistApi(http: HttpClient): PlaylistRepository {
  return {
    async list() {
      try {
        const { data } = await http.get<Paginated<Playlist> | Playlist[]>(
          '/api/tracks/playlists/',
        )
        return unwrap(data)
      } catch (error) {
        throw toAppError(error, 'No se pudieron cargar tus playlists.')
      }
    },

    async create(input) {
      try {
        const { data } = await http.post<Playlist>('/api/tracks/playlists/', input)
        return data
      } catch (error) {
        throw toAppError(error, 'No se pudo crear la playlist.')
      }
    },

    async get(id: number) {
      try {
        const { data } = await http.get<RawPlaylistDetail>(
          `/api/tracks/playlists/${id}/`,
        )
        return mapDetail(data)
      } catch (error) {
        throw toAppError(error, 'No se pudo cargar la playlist.')
      }
    },

    async addTrack(playlistId: number, trackId: number) {
      try {
        const { data } = await http.post<RawPlaylistDetail>(
          `/api/tracks/playlists/${playlistId}/tracks/`,
          { track_id: trackId },
        )
        return mapDetail(data)
      } catch (error) {
        throw toAppError(error, 'No se pudo añadir la canción.')
      }
    },

    async removeTrack(playlistId: number, trackId: number) {
      try {
        await http.delete(`/api/tracks/playlists/${playlistId}/tracks/${trackId}/`)
      } catch (error) {
        throw toAppError(error, 'No se pudo quitar la canción.')
      }
    },
  }
}
