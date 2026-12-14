import { useQuery } from '@tanstack/react-query'
import { useServices } from '../services-context'

export function useHealth() {
  const { system } = useServices()
  return useQuery({
    queryKey: ['health'],
    queryFn: () => system.health(),
    retry: false,
  })
}
