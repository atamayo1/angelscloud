import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/application/auth-context'
import { useServices } from '@/application/services-context'
import type { DiscoveryQuery } from '@/domain/track'

export function useExplore(query: DiscoveryQuery, enabled = true) {
  const { tracks } = useServices()
  return useQuery({
    queryKey: ['audius', query],
    queryFn: ({ signal }) => tracks.explore(query, signal),
    staleTime: 10 * 60 * 1000,
    retry: 1,
    enabled,
  })
}

export function useSavedSongs() {
  const { user } = useAuth()
  const client = useQueryClient()
  const key = 'ac.audius.saved.' + (user?.id ?? 'guest')
  const queryKey = ['saved-songs', key]
  const { data: ids } = useQuery<string[]>({
    queryKey,
    staleTime: Infinity,
    initialData: () => {
      try {
        const saved = JSON.parse(localStorage.getItem(key) ?? '[]')
        return Array.isArray(saved) ? saved.filter(id => typeof id === 'string' && /^[a-zA-Z0-9]+$/.test(id)) : []
      } catch {
        return []
      }
    },
    enabled: false,
  })
  function toggle(id: string) {
    const next = ids.includes(id) ? ids.filter(x => x !== id) : [id, ...ids]
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      // Si el almacenamiento está bloqueado, los cambios solo duran la sesión.
    }
    client.setQueryData(queryKey, next)
  }
  return { ids, toggle }
}
