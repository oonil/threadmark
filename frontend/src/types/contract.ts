export type Attachment = { id: string; filename: string; size: number }

export type AgentReplyMeta = { sprite: string; model: string; durationMs: number }

export type Message = {
  id: string
  channelId: string
  parentId: string | null
  author: 'you' | `agent:${string}`
  body: string
  status: 'done' | 'pending' | 'error'
  createdAt: string
  runStatus?: AgentRunStatus
  runMode?: AgentRunMode
  meta?: AgentReplyMeta | null
  attachments?: Attachment[]
  replyCount: number
}

export type AgentRunStatus = 'queued' | 'working' | 'completed' | 'failed'
export type AgentRunMode = 'mock' | 'pi'
export type RunStep = { stage: string; createdAt: string; statusCode?: number }
export type AgentRun = {
  id: string
  agent: string
  mode: AgentRunMode
  status: AgentRunStatus
  channelId: string
  channelName: string
  threadId: string
  createdAt: string
  steps: RunStep[]
  error?: string
}

export type Channel = { id: string; name: string; description: string | null; createdAt: string }
export type ChannelInput = { name: string; description?: string }
export type AgentSettings = {
  answerMode: 'strict' | 'open'
  maxOutputTokens: number
  maxReplyWords: number | null
  temperature: number | null
}

export type AgentInfo = { name: string; displayName: string; description: string; available?: boolean; mode?: AgentRunMode; settings?: AgentSettings }
export type CreateAgentInput = Pick<AgentInfo, 'name' | 'displayName' | 'description'> & { basePrompt: string; settings?: Partial<AgentSettings> }
export type AgentTemplate = { name: string; displayName: string; description: string; installed: boolean }
export type Workspace = { channels: Channel[]; agents: AgentInfo[]; filesEnabled?: boolean }
