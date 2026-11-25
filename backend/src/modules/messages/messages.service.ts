import { AppError } from '../../shared/errors.js'
import { createId } from '../../shared/ids.js'
import type { AgentMode, Message } from '../../shared/types.js'
import type { createMessagesRepository } from './messages.repository.js'

export type MessagesService = ReturnType<typeof createMessagesService>

export function createMessagesService(repository: ReturnType<typeof createMessagesRepository>) {
  function checkParent(channelId: string, parentId: string | null) {
    if (parentId !== null && !repository.findRoot(channelId, parentId)) {
      throw new AppError('BAD_REQUEST', 'Thread parent must be a channel message')
    }
  }

  return {
    remove(channelId: string, messageId: string) {
      if (!repository.remove(channelId, messageId, new Date().toISOString())) {
        throw new AppError('NOT_FOUND', 'Message not found')
      }
    },
    list(channelId: string, parentId: string | null) {
      checkParent(channelId, parentId)
      return repository.list(channelId, parentId)
    },
    create(channelId: string, parentId: string | null, body: string): Message {
      checkParent(channelId, parentId)
      const message: Message = {
        id: createId(), channelId, parentId, body, author: 'you', status: 'done',
        createdAt: new Date().toISOString(), replyCount: 0,
      }
      repository.insert(message)
      return message
    },
    createAgentReply(source: Message, agent: string, mode: AgentMode, error?: string): Message {
      const message: Message = {
        id: createId(), channelId: source.channelId, parentId: source.parentId ?? source.id,
        author: `agent:${agent}`, body: error ?? '', status: error ? 'error' : 'pending',
        createdAt: new Date().toISOString(), replyCount: 0,
        runStatus: error ? 'failed' : 'queued', runMode: mode,
      }
      repository.insert(message)
      return message
    },
    context(channelId: string, threadId: string, triggerId: string, triggerBody: string) {
      return {
        root: (repository.findRoot(channelId, threadId)?.body ?? '').slice(0, 2000),
        recent: repository.recent(channelId, threadId, triggerId),
        request: triggerBody.slice(0, 2000),
      }
    },
    finishAgentReply: repository.finish,
  }
}
