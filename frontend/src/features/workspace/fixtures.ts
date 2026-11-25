import type { AgentMessageProps } from '@/features/agents'
import type { AgentInfo, Message } from '@/types/contract'

export const sampleAgents: AgentInfo[] = [{ name: 'note-helper', displayName: 'Note Helper', description: 'Summarizes saved articles' }]

export const sampleLink: Message = {
  id: 'sample-link',
  channelId: 'sample-channel',
  parentId: null,
  author: 'you',
  body: 'https://www.katelynlesse.com/blog/new-problems-for-engineers-to-solve',
  status: 'done',
  createdAt: '2026-11-24T10:27:00Z',
  replyCount: 2,
}

export const sampleRequest: Message = {
  ...sampleLink,
  id: 'sample-request',
  parentId: sampleLink.id,
  body: '@note-helper Summarize this in 50 words.',
  createdAt: '2026-11-24T10:28:00Z',
  replyCount: 0,
}

export const sampleAgentReply: AgentMessageProps = {
  name: 'Note Helper',
  runStatus: 'completed',
  state: 'done',
  time: '10:28 AM',
  body: 'Multiagent systems create new engineering work. Teams need infrastructure that handles bursts of activity, ways to identify agents and limit their permissions, and isolation for untrusted code. They also need monitoring and a way to stop a system when it goes off course. Solving these problems makes larger deployments more trustworthy.',
}
