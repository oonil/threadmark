import { AppError } from '../../shared/errors.js'
import { createId } from '../../shared/ids.js'
import type { Channel } from '../../shared/types.js'
import type { createChannelsRepository } from './channels.repository.js'

export type ChannelsService = ReturnType<typeof createChannelsService>

export function createChannelsService(repository: ReturnType<typeof createChannelsRepository>) {
  return {
    list: repository.list,
    assertExists(workspaceId: string, channelId: string) {
      if (!repository.findById(workspaceId, channelId)) {
        throw new AppError('NOT_FOUND', 'Channel not found')
      }
    },
    create(workspaceId: string, name: string): Channel {
      const channel = { id: createId(), name, createdAt: new Date().toISOString() }
      if (!repository.insert(workspaceId, channel)) {
        throw new AppError('BAD_REQUEST', 'Channel name already exists')
      }
      return channel
    },
  }
}
