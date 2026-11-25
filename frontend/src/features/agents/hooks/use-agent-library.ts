import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { workspaceKeys } from '@/features/workspace'
import type { AgentTemplate, Workspace } from '@/types/contract'
import { getAgentLibrary, installAgent } from '../api/agent-library.api'

const libraryKey = (key: string) => ['agents-library', key] as const

export function useAgentLibrary(key: string) {
  return useQuery({ queryKey: libraryKey(key), queryFn: () => getAgentLibrary(key) })
}

export function useInstallAgent(key: string, name: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => installAgent(key, name),
    onSuccess: async (agent) => {
      const workspace = { queryKey: workspaceKeys.detail(key) }
      const library = { queryKey: libraryKey(key) }
      await Promise.all([queryClient.cancelQueries(workspace), queryClient.cancelQueries(library)])
      queryClient.setQueryData<Workspace>(workspace.queryKey, (data) =>
        data && { ...data, agents: [...data.agents.filter(({ name }) => name !== agent.name), agent] })
      queryClient.setQueryData<{ agents: AgentTemplate[] }>(library.queryKey, (data) =>
        data && { agents: data.agents.map((template) =>
          template.name === name ? { ...template, installed: true } : template) })
      void queryClient.invalidateQueries(workspace)
      void queryClient.invalidateQueries(library)
    },
  })
}
