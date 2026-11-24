import { AppError } from '../../shared/errors.js'
import { createId } from '../../shared/ids.js'
import type { Message } from '../../shared/types.js'
import type { createMessagesRepository } from './messages.repository.js'

export type MessagesService = ReturnType<typeof createMessagesService>

export function createMessagesService(repository: ReturnType<typeof createMessagesRepository>) {
  function checkParent(channelId: string, parentId: string | null) {
    if (parentId !== null && !repository.findRoot(channelId, parentId)) {
      throw new AppError('BAD_REQUEST', 'Thread parent must be a channel message')
    }
  }

  return {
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
  }
}
