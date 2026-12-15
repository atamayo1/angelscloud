import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useServices } from '../services-context'

export function useTracks() {
  const { tracks } = useServices()
  return useQuery({
    queryKey: ['tracks', 'mine'],
    queryFn: () => tracks.list({ scope: 'mine' }),
  })
}

export function useSetPublished() {
  const { tracks } = useServices()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, isPublic }: { id: number; isPublic: boolean }) =>
      tracks.setPublished(id, isPublic),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tracks'] })
      void queryClient.invalidateQueries({ queryKey: ['discover'] })
      void queryClient.invalidateQueries({ queryKey: ['artists'] })
    },
  })
}
