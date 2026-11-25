import type { AgentMessageProps } from '@/features/agents'
import type { AgentInfo, Message } from '@/types/contract'

export const sampleAgents: AgentInfo[] = [{ name: 'mock', displayName: 'Mock', description: 'Tests the Sprite workflow with sample output' }]

export const sampleLink: Message = {
  id: 'sample-link',
  channelId: 'sample-channel',
  parentId: null,
  author: 'you',
  body: '@mock test this thread with the saved link https://example.com/reading/keeping-useful-notes',
  status: 'done',
  createdAt: '2026-11-24T10:27:00Z',
  replyCount: 1,
}

export const sampleAgentReply: AgentMessageProps = {
  name: 'Mock',
  runMode: 'mock',
  runStatus: 'completed',
  state: 'done',
  time: '3:58 PM',
  body: '**Mock run complete.** I received the thread and your request. This sample verifies the Sprite workflow.',
}
