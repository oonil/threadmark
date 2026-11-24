import type { AgentMessageProps } from '@/features/agents'
import type { AgentInfo, Message } from '@/types/contract'

export const sampleAgents: AgentInfo[] = [{ name: 'reader', description: 'Summarizes a saved link or note' }]

export const sampleLink: Message = {
  id: 'sample-link',
  channelId: 'sample-channel',
  parentId: null,
  author: 'you',
  body: 'Can @reader pull out the main ideas? https://example.com/reading/keeping-useful-notes',
  status: 'done',
  createdAt: '2026-11-24T10:27:00Z',
  replyCount: 1,
}

export const sampleAgentReply: AgentMessageProps = {
  name: 'reader',
  state: 'done',
  time: '3:58 PM',
  body: 'The key idea is to keep **one useful takeaway** with each saved link. A short note makes it easier to find later, even when the title is vague.',
  meta: { sprite: 'sample-sprite', model: 'glm-5.3', durationMs: 3800 },
}
