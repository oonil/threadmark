import { AppError } from '../../shared/errors.js'
import { createId, createWorkspaceKey } from '../../shared/ids.js'
import type { createWorkspacesRepository } from './workspaces.repository.js'

export type WorkspacesService = ReturnType<typeof createWorkspacesService>

export function createWorkspacesService(repository: ReturnType<typeof createWorkspacesRepository>) {
  return {
    create() {
      const key = createWorkspaceKey()
      repository.insert(createId(), key, new Date().toISOString())
      return { key }
    },
    resolveId(key: string) {
      const workspace = repository.findByKey(key)
      if (!workspace) throw new AppError('NOT_FOUND', 'Workspace not found')
      return workspace.id
    },
  }
}
