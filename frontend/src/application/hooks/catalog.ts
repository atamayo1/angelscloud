import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { TrackQuery } from '@/domain/track'
import { useServices } from '../services-context'

export function useDiscover(query: TrackQuery) {
  const { tracks } = useServices()
  return useQuery({
    queryKey: ['discover', query],
    queryFn: () => tracks.list(query),
  })
}

export function useTrackDetail(id: number | undefined) {
  const { tracks } = useServices()
  return useQuery({
    queryKey: ['track', id],
    queryFn: () => tracks.get(id!),
    enabled: Boolean(id && id > 0),
    retry: false,
  })
}

export function useLikedTracks(enabled: boolean) {
  const { tracks } = useServices()
  return useQuery({
    queryKey: ['liked'],
    queryFn: () => tracks.liked(),
    enabled,
  })
}

export function useRecentTracks(enabled: boolean) {
  const { tracks } = useServices()
  return useQuery({
    queryKey: ['recent'],
    queryFn: () => tracks.recent(),
    enabled,
  })
}

export function useToggleLike() {
  const { tracks } = useServices()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => tracks.toggleLike(id),
    onSuccess: (_data, id) => {
      void queryClient.invalidateQueries({ queryKey: ['tracks'] })
      void queryClient.invalidateQueries({ queryKey: ['discover'] })
      void queryClient.invalidateQueries({ queryKey: ['liked'] })
      void queryClient.invalidateQueries({ queryKey: ['track', id] })
      void queryClient.invalidateQueries({ queryKey: ['playlist'] })
    },
  })
}
