import type { StudioRepository } from '@/application/ports'
import type { StudioJob, StudioKind } from '@/domain/studio'
import type { HttpClient } from './client'
import { toAppError } from './errors'
import { unwrap, type Paginated } from './pagination'

export function createStudioApi(http: HttpClient): StudioRepository {
  return {
    async listJobs() {
      try {
        const { data } = await http.get<Paginated<StudioJob> | StudioJob[]>(
          '/api/studio/jobs/',
        )
        return unwrap(data)
      } catch (error) {
        throw toAppError(error, 'No se pudieron cargar tus jobs.')
      }
    },

    async getJob(id: number | string) {
      try {
        const { data } = await http.get<StudioJob>(`/api/studio/jobs/${id}/`)
        return data
      } catch (error) {
        throw toAppError(error, 'No se pudo cargar el job.')
      }
    },

    async createJob(file: File, kind: StudioKind) {
      try {
        const form = new FormData()
        form.append('audio', file)
        form.append('kind', kind)
        const { data } = await http.post<StudioJob>(
          '/api/studio/jobs/',
          form,
        )
        return data
      } catch (error) {
        throw toAppError(error, 'No se pudo crear el job.')
      }
    },
  }
}
