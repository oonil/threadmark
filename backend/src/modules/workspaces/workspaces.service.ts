import { AppError } from '../../shared/errors.js'
import { defaultChannelDescription, defaultChannelName } from '../../shared/default-channel.js'
import { createId, createWorkspaceKey } from '../../shared/ids.js'
import type { ChannelsService } from '../channels/channels.service.js'
import type { createWorkspacesRepository } from './workspaces.repository.js'

export type WorkspacesService = ReturnType<typeof createWorkspacesService>

export function createWorkspacesService(
  repository: ReturnType<typeof createWorkspacesRepository>,
  channels: ChannelsService,
  installDefaultAgents: (workspaceId: string) => void,
) {
  return {
    create() {
      const key = createWorkspaceKey()
      const id = createId()
      repository.transaction(() => {
        repository.insert(id, key, new Date().toISOString())
        channels.create(id, defaultChannelName, defaultChannelDescription)
        installDefaultAgents(id)
      })
      return { key }
    },
    resolveId(key: string) {
      const workspace = repository.findByKey(key)
      if (!workspace) throw new AppError('NOT_FOUND', 'Workspace not found')
      return workspace.id
    },
  }
}
