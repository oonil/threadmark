import { AppError } from '../../shared/errors.js'
import { defaultChannelDescription, defaultChannelName } from '../../shared/default-channel.js'
import { createId, createWorkspaceKey } from '../../shared/ids.js'
import type { ChannelsService } from '../channels/channels.service.js'
import type { createWorkspacesRepository } from './workspaces.repository.js'

export type WorkspacesService = ReturnType<typeof createWorkspacesService>

export function createWorkspacesService(
  repository: ReturnType<typeof createWorkspacesRepository>,
  channels: ChannelsService,
) {
  return {
    create() {
      const key = createWorkspaceKey()
      const id = createId()
      repository.transaction(() => {
        repository.insert(id, key, new Date().toISOString())
        channels.create(id, defaultChannelName, defaultChannelDescription)
      })
      return { key }
    },
    resolveId(key: string) {
      const workspace = repository.findByKey(key)
      if (!workspace) throw new AppError('NOT_FOUND', 'Workspace not found')
      return workspace.id
    },
    // The caller holds the run admission transaction while checking the cap and reserving.
    reserveSprite(workspaceId: string, cap: number) {
      const existing = repository.findSprite(workspaceId)
      if (existing) return existing
      if (repository.countSprites() >= cap) return undefined
      const name = `threadmark-${Buffer.from(workspaceId).toString('hex')}`
      repository.reserveSprite(workspaceId, name)
      return name
    },
  }
}
