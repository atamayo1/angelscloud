import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { StudioKind } from '@/domain/studio'
import { useAuth } from '../auth-context'
import { useServices } from '../services-context'

export function useStudioJobs() {
  const { studio } = useServices()
  return useQuery({
    queryKey: ['studio-jobs'],
    queryFn: () => studio.listJobs(),
  })
}

export function useStudioJob(id: string | undefined) {
  const { studio } = useServices()
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: ['studio-job', id],
    queryFn: () => studio.getJob(id!),
    enabled: Boolean(id),
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status === 'queued' || status === 'running' ? 2000 : false
    },
  })

  const status = query.data?.status
  useEffect(() => {
    if (status === 'done') {
      void queryClient.invalidateQueries({ queryKey: ['tracks'] })
    }
  }, [status, queryClient])

  return query
}

export function useCreateStudioJob() {
  const { studio } = useServices()
  const { refreshMe } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ file, kind }: { file: File; kind: StudioKind }) =>
      studio.createJob(file, kind),
    onSuccess: async () => {
      await refreshMe()
      void queryClient.invalidateQueries({ queryKey: ['studio-jobs'] })
      void queryClient.invalidateQueries({ queryKey: ['tracks'] })
    },
  })
}
