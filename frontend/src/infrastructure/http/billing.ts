import type { BillingRepository } from '@/application/ports'
import type { CheckoutSession, CreditPack } from '@/domain/billing'
import type { HttpClient } from './client'
import { toAppError } from './errors'
import { unwrap, type Paginated } from './pagination'

export function createBillingApi(http: HttpClient): BillingRepository {
  return {
    async listPacks() {
      try {
        const { data } = await http.get<Paginated<CreditPack> | CreditPack[]>(
          '/api/billing/packs/',
        )
        return unwrap(data)
      } catch (error) {
        throw toAppError(error, 'No se pudieron cargar los packs.')
      }
    },

    async checkout(packCode: string) {
      try {
        const { data } = await http.post<CheckoutSession>(
          '/api/billing/checkout/',
          { pack_code: packCode },
        )
        return data
      } catch (error) {
        throw toAppError(error, 'No se pudo iniciar el pago.')
      }
    },

    async confirmSandbox(paymentId: number) {
      try {
        const { data } = await http.post<{ credits: number }>(
          `/api/billing/payments/${paymentId}/confirm/`,
        )
        return data.credits
      } catch (error) {
        throw toAppError(error, 'No se pudo confirmar el pago sandbox.')
      }
    },
  }
}
