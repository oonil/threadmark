export type Message = {
  id: string
  channelId: string
  parentId: string | null
  author: 'you' | `agent:${string}`
  body: string
  status: 'done' | 'pending' | 'error'
  createdAt: string
  replyCount: number
}

export type Channel = { id: string; name: string; createdAt: string }
export type AgentInfo = { name: string; description: string }
export type Workspace = { channels: Channel[]; agents: AgentInfo[] }
