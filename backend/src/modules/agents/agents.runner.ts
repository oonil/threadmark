import type { RunProgress } from '../../shared/types.js'

export type AgentContext = {
  root: string
  recent: string[]
  request: string
}

export type RunLocation = { runId: string; spriteName: string; startedAt: number | null }
export const runDeadlineMs = 90_000

export type AgentRunner = ((input: RunLocation & {
  agent: string
  basePrompt: string
  mode: string
  model?: string | null
  context: AgentContext
}, signal?: AbortSignal, report?: (progress: RunProgress) => void) => Promise<string>) & {
  recover?: (run: RunLocation, signal?: AbortSignal, report?: (progress: RunProgress) => void) => Promise<string>
  cleanup?: (run: RunLocation) => Promise<void>
}

export class AgentExecutionError extends Error {}
