import type { SystemRepository } from '@/application/ports'
import type { HealthInfo } from '@/domain/system'
import type { HttpClient } from './client'
import { toAppError } from './errors'

export function createSystemApi(http: HttpClient): SystemRepository {
  return {
    async health() {
      try {
        const { data } = await http.get<HealthInfo>('/api/health/')
        return data
      } catch (error) {
        throw toAppError(error, 'Sin conexión con el servidor.')
      }
    },
  }
}
