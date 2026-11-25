export type Attachment = { id: string; filename: string; size: number }

export type AgentReplyMeta = { sprite: string; model: string; durationMs: number }

export type Channel = { id: string; name: string; description: string | null; createdAt: string }

export type RunStatus = 'queued' | 'working' | 'completed' | 'failed'
export type AgentMode = 'mock' | 'pi'

export type RunProgress = { stage: string; statusCode?: number }
export type RunStep = RunProgress & { createdAt: string }

export type Message = {
  id: string
  channelId: string
  parentId: string | null
  author: 'you' | `agent:${string}`
  body: string
  status: 'done' | 'pending' | 'error'
  createdAt: string
  runStatus?: RunStatus
  runMode?: AgentMode
  meta?: AgentReplyMeta | null
  attachments?: Attachment[]
  replyCount: number
}

export type AgentSettings = {
  answerMode: 'strict' | 'open'
  maxOutputTokens: number
  maxReplyWords: number | null
  temperature: number | null
}

export type AgentInfo = { name: string; displayName: string; description: string; available?: boolean; mode?: AgentMode; settings?: AgentSettings }

export type AgentRun = {
  id: string
  agent: string
  mode: AgentMode
  status: RunStatus
  channelId: string
  channelName: string
  threadId: string
  createdAt: string
  steps: RunStep[]
  error?: string
}

export type AgentTemplate = { name: string; displayName: string; description: string; installed: boolean }
