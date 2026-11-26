import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { notificationsKey } from '@/features/notifications'
import { workspacePath } from '@/app/paths'
import { ApiError } from '@/lib/http'
import type { Channel, Workspace } from '@/types/contract'
import { createWorkspace, getWorkspace } from '../api/workspace.api'
import { saveWorkspace } from '../lib/saved-key'

export const workspaceKeys = {
  detail: (key: string) => ['workspace', key] as const,
}

const workspaceQuery = (key: string) => queryOptions({
  queryKey: workspaceKeys.detail(key),
  queryFn: () => getWorkspace(key),
})

export function useWorkspace(key: string) {
  return useQuery({
    ...workspaceQuery(key),
    retry: (attempt, error) => !(error instanceof ApiError && error.status === 404) && attempt < 3,
  })
}

export function useCreateWorkspace() {
  const navigate = useNavigate()

  return useMutation({
    mutationFn: createWorkspace,
    onSuccess: ({ key }) => {
      saveWorkspace(key)
      void navigate(workspacePath(key))
    },
  })
}

export function useJoinWorkspace() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ key, path }: { key: string; path: string }) => {
      await queryClient.fetchQuery(workspaceQuery(key))
      return { key, path }
    },
    onSuccess: ({ key, path }) => {
      saveWorkspace(key)
      void navigate(path)
    },
  })
}

export function useCacheChannel(key: string) {
  const queryClient = useQueryClient()

  return (channel: Channel) => {
    const queryKey = workspaceKeys.detail(key)
    queryClient.setQueryData<Workspace>(queryKey, (data) => {
      if (!data) return data
      const exists = data.channels.some(({ id }) => id === channel.id)
      const channels = exists
        ? data.channels.map((current) => current.id === channel.id ? channel : current)
        : [...data.channels, channel]
      return { ...data, channels }
    })
    void queryClient.invalidateQueries({ queryKey })
  }
}

export function useForgetChannel(key: string) {
  const queryClient = useQueryClient()

  return async (channelId: string) => {
    const queryKey = workspaceKeys.detail(key)
    await queryClient.cancelQueries({ queryKey, exact: true })
    queryClient.setQueryData<Workspace>(queryKey, (data) => data && ({
      ...data, channels: data.channels.filter(({ id }) => id !== channelId),
    }))
    void queryClient.invalidateQueries({ queryKey })
    void queryClient.invalidateQueries({ queryKey: notificationsKey(key) })
  }
}
