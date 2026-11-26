import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { workspaceKeys } from '@/features/workspace'
import type { AgentInfo, AgentTemplate, CreateAgentInput, Workspace } from '@/types/contract'
import { createAgent, getAgentLibrary, getAgentPrompt, installAgent } from '../api/agent-library.api'

const libraryKey = (key: string) => ['agents-library', key] as const

export function useAgentLibrary(key: string) {
  return useQuery({ queryKey: libraryKey(key), queryFn: () => getAgentLibrary(key) })
}

export function useAgentPrompt(key: string, name: string, open: boolean) {
  return useQuery({
    queryKey: ['agent-prompt', key, name],
    queryFn: () => getAgentPrompt(key, name),
    enabled: open,
  })
}

export function useInstallAgent(key: string, name: string) {
  const queryClient = useQueryClient()
  const cacheAgent = useCacheAgent(key)
  return useMutation({
    mutationFn: () => installAgent(key, name),
    onSuccess: async (agent) => {
      const library = { queryKey: libraryKey(key) }
      await Promise.all([cacheAgent(agent), queryClient.cancelQueries(library)])
      queryClient.setQueryData<{ agents: AgentTemplate[] }>(library.queryKey, (data) =>
        data && { agents: data.agents.map((template) =>
          template.name === name ? { ...template, installed: true } : template) })
      void queryClient.invalidateQueries(library)
    },
  })
}

export function useCreateAgent(key: string, onCreated: (agent: AgentInfo) => void) {
  const cacheAgent = useCacheAgent(key)
  return useMutation({
    mutationFn: (input: CreateAgentInput) => createAgent(key, input),
    onSuccess: async (agent) => {
      await cacheAgent(agent)
      onCreated(agent)
    },
  })
}

function useCacheAgent(key: string) {
  const queryClient = useQueryClient()
  return async (agent: AgentInfo) => {
    const queryKey = workspaceKeys.detail(key)
    await queryClient.cancelQueries({ queryKey })
    queryClient.setQueryData<Workspace>(queryKey, (data) =>
      data && { ...data, agents: [...data.agents.filter(({ name }) => name !== agent.name), agent] })
    void queryClient.invalidateQueries({ queryKey })
  }
}
