export type Channel = { id: string; name: string; description: string | null; createdAt: string }

export type RunStatus = 'queued' | 'working' | 'completed' | 'failed'

export type Message = {
  id: string
  channelId: string
  parentId: string | null
  author: 'you' | `agent:${string}`
  body: string
  status: 'done' | 'pending' | 'error'
  createdAt: string
  runStatus?: RunStatus
  runMode?: 'mock'
  replyCount: number
}

export type AgentInfo = { name: string; displayName: string; description: string; available?: boolean }

export type AgentRun = {
  id: string
  agent: string
  mode: 'mock'
  status: RunStatus
  channelId: string
  channelName: string
  threadId: string
  createdAt: string
}

export type AgentTemplate = { name: string; displayName: string; description: string; installed: boolean }
