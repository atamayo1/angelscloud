import type { TrackRepository } from '@/application/ports'
import type { Track } from '@/domain/track'
import type { HttpClient } from './client'
import { toAppError } from './errors'
import { unwrap, type Paginated } from './pagination'

export function createTrackApi(http: HttpClient): TrackRepository {
  return {
    async list() {
      try {
        const { data } = await http.get<Paginated<Track> | Track[]>(
          '/api/tracks/',
        )
        return unwrap(data)
      } catch (error) {
        throw toAppError(error, 'No se pudo cargar tu biblioteca.')
      }
    },
  }
}
