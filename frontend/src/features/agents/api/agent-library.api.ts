import { workspacePath } from '@/app/paths'
import { request } from '@/lib/http'
import type { AgentInfo, AgentTemplate } from '@/types/contract'

export const getAgentLibrary = (key: string) =>
  request<{ agents: AgentTemplate[] }>(`${workspacePath(key)}/agents-library`)

export const installAgent = (key: string, name: string) =>
  request<AgentInfo>(`${workspacePath(key)}/agents-library/${encodeURIComponent(name)}/install`, { method: 'POST' })
