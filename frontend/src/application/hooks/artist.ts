import { useQuery } from '@tanstack/react-query'
import { useServices } from '../services-context'

export function usePublicArtist(slug: string | undefined) {
  const { artist } = useServices()
  return useQuery({
    queryKey: ['artist', slug],
    queryFn: () => artist.getPublic(slug!),
    enabled: Boolean(slug),
    retry: false,
  })
}
