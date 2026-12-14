import type { ArtistRepository } from '@/application/ports'
import type { ArtistProfile, PublicArtist } from '@/domain/artist'
import type { HttpClient } from './client'
import { toAppError } from './errors'
import { unwrap, type Paginated } from './pagination'
import { mapTrack } from './tracks'

export function createArtistApi(http: HttpClient): ArtistRepository {
  return {
    async me() {
      try {
        const { data } = await http.get<ArtistProfile>('/api/artists/me/')
        return data
      } catch (error) {
        throw toAppError(error, 'No se pudo cargar tu perfil de artista.')
      }
    },

    async updateMe(input) {
      try {
        const { data } = await http.patch<ArtistProfile>(
          '/api/artists/me/',
          input,
        )
        return data
      } catch (error) {
        throw toAppError(error, 'No se pudo actualizar tu perfil.')
      }
    },

    async getPublic(slug) {
      try {
        const { data } = await http.get<PublicArtist>(
          `/api/artists/${slug}/`,
        )
        return { ...data, tracks: data.tracks.map(mapTrack) }
      } catch (error) {
        throw toAppError(error, 'No se pudo cargar la página del artista.')
      }
    },

    async listPublic(q?: string) {
      try {
        const { data } = await http.get<Paginated<ArtistProfile> | ArtistProfile[]>(
          '/api/artists/',
          { params: q ? { q } : undefined },
        )
        return unwrap(data)
      } catch (error) {
        throw toAppError(error, 'No se pudieron cargar los artistas.')
      }
    },
  }
}
