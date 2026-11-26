import { workspacePath } from '@/app/paths'
import { json, request } from '@/lib/http'
import type { AgentInfo, AgentTemplate, CreateAgentInput } from '@/types/contract'

export const getAgentLibrary = (key: string) =>
  request<{ agents: AgentTemplate[] }>(`${workspacePath(key)}/agents-library`)

export const getAgentPrompt = (key: string, name: string) =>
  request<{ basePrompt: string }>(`${workspacePath(key)}/agents/${encodeURIComponent(name)}/prompt`)

export const installAgent = (key: string, name: string) =>
  request<AgentInfo>(`${workspacePath(key)}/agents-library/${encodeURIComponent(name)}/install`, { method: 'POST' })

export const createAgent = (key: string, input: CreateAgentInput) =>
  request<AgentInfo>(`${workspacePath(key)}/agents`, json(input))
