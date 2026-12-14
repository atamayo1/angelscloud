import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth-context'
import { useServices } from '../services-context'

export function useCreditPacks() {
  const { billing } = useServices()
  return useQuery({
    queryKey: ['credit-packs'],
    queryFn: () => billing.listPacks(),
  })
}

export function useCheckout() {
  const { billing } = useServices()
  return useMutation({
    mutationFn: (packCode: string) => billing.checkout(packCode),
  })
}

export function useConfirmSandbox() {
  const { billing } = useServices()
  const { refreshMe } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (paymentId: number) => billing.confirmSandbox(paymentId),
    onSuccess: async () => {
      await refreshMe()
      void queryClient.invalidateQueries({ queryKey: ['credit-packs'] })
    },
  })
}
