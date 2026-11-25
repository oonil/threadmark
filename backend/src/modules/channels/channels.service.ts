import { defaultChannelName } from '../../shared/default-channel.js'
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
    create(workspaceId: string, name: string, description?: string): Channel {
      const channel = { id: createId(), name, description: description || null, createdAt: new Date().toISOString() }
      if (!repository.insert(workspaceId, channel)) {
        throw new AppError('BAD_REQUEST', 'Channel name already exists')
      }
      return channel
    },
    remove(workspaceId: string, channelId: string) {
      repository.transaction(() => {
        const current = repository.findById(workspaceId, channelId)
        if (!current) throw new AppError('NOT_FOUND', 'Channel not found')
        if (current.name === defaultChannelName) throw new AppError('BAD_REQUEST', 'The unsorted channel cannot be deleted')
        repository.remove(workspaceId, channelId, new Date().toISOString())
      })
    },
    update(workspaceId: string, channelId: string, changes: { name?: string; description?: string }): Channel {
      return repository.transaction(() => {
        const current = repository.findById(workspaceId, channelId)
        if (!current) throw new AppError('NOT_FOUND', 'Channel not found')

        if (current.name === defaultChannelName) {
          throw new AppError('BAD_REQUEST', 'The unsorted channel cannot be edited')
        }

        const name = changes.name ?? current.name
        const description = changes.description === undefined ? current.description : changes.description || null
        const channel = { ...current, name, description }
        if (!repository.update(workspaceId, channel)) {
          throw new AppError('BAD_REQUEST', 'Channel name already exists')
        }
        return channel
      })
    },
  }
}
