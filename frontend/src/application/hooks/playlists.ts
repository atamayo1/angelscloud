import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useServices } from '../services-context'

export function usePlaylists(enabled: boolean) {
  const { playlists } = useServices()
  return useQuery({
    queryKey: ['playlists'],
    queryFn: () => playlists.list(),
    enabled,
  })
}

export function usePlaylist(id: number | undefined) {
  const { playlists } = useServices()
  return useQuery({
    queryKey: ['playlist', id],
    queryFn: () => playlists.get(id!),
    enabled: Boolean(id && id > 0),
    retry: false,
  })
}

export function useCreatePlaylist() {
  const { playlists } = useServices()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: playlists.create,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['playlists'] })
    },
  })
}

export function useAddToPlaylist() {
  const { playlists } = useServices()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      playlistId,
      trackId,
    }: {
      playlistId: number
      trackId: number
    }) => playlists.addTrack(playlistId, trackId),
    onSuccess: (_data, { playlistId }) => {
      void queryClient.invalidateQueries({ queryKey: ['playlists'] })
      void queryClient.invalidateQueries({ queryKey: ['playlist', playlistId] })
    },
  })
}

export function useRemoveFromPlaylist() {
  const { playlists } = useServices()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      playlistId,
      trackId,
    }: {
      playlistId: number
      trackId: number
    }) => playlists.removeTrack(playlistId, trackId),
    onSuccess: (_data, { playlistId }) => {
      void queryClient.invalidateQueries({ queryKey: ['playlists'] })
      void queryClient.invalidateQueries({ queryKey: ['playlist', playlistId] })
    },
  })
}
