import { useQuery } from '@tanstack/react-query'
import { useServices } from '../services-context'

export function useTracks() {
  const { tracks } = useServices()
  return useQuery({
    queryKey: ['tracks'],
    queryFn: () => tracks.list(),
  })
}
