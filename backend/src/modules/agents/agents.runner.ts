import type { AgentSettings, Attachment, RunProgress } from '../../shared/types.js'

export type AgentArtifact = { filename: string; text: string }
export type AgentResult = string | { reply: string; artifact: AgentArtifact }

export type AgentContext = {
  root: string
  recent: string[]
  request: string
  attachments?: (Attachment & { url: string })[]
}

export type RunLocation = { runId: string; spriteName: string; startedAt: number | null; workspaceId?: string }
export const runDeadlineMs = 90_000

export type AgentRunner = ((input: RunLocation & {
  agent: string
  basePrompt: string
  mode: string
  model?: string | null
  context: AgentContext
  settings?: AgentSettings
}, signal?: AbortSignal, report?: (progress: RunProgress) => void) => Promise<AgentResult>) & {
  recover?: (run: RunLocation, signal?: AbortSignal, report?: (progress: RunProgress) => void) => Promise<AgentResult>
  cleanup?: (run: RunLocation) => Promise<void>
}

export class AgentExecutionError extends Error {}
