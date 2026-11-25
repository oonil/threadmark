import type { RunProgress } from '../../shared/types.js'

export type AgentContext = {
  root: string
  recent: string[]
  request: string
}

export type AgentRunner = (input: {
  spriteName: string
  agent: string
  basePrompt: string
  mode: string
  model?: string | null
  context: AgentContext
}, signal?: AbortSignal, report?: (progress: RunProgress) => void) => Promise<string>

export class AgentExecutionError extends Error {}
