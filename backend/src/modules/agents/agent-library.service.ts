import { AppError } from '../../shared/errors.js'
import type { AgentInfo } from '../../shared/types.js'
import type { AgentDefinition, AgentLibraryRepository } from './agent-library.repository.js'

export function createAgentLibraryService(repository: AgentLibraryRepository, runnerReady: boolean) {
  function describe({ name, displayName, description, mode }: AgentDefinition): AgentInfo {
    return { name, displayName, description, available: runnerReady && mode === 'mock' }
  }

  return {
    templates: repository.listTemplates,
    installed: (workspaceId: string) => repository.listInstalled(workspaceId).map(describe),
    install(workspaceId: string, slug: string) {
      return repository.transaction(() => {
        const created = repository.install(workspaceId, slug)
        const definition = repository.findInstalled(workspaceId, slug)
        if (!definition) throw new AppError('NOT_FOUND', 'Agent template not found')
        return { created, agent: describe(definition) }
      })
    },
    mentioned(workspaceId: string, body: string) {
      const text = body.replace(/https?:\/\/[^\s<>"']+/gi, ' ')
      for (const [, name] of text.matchAll(/(?<![\p{L}\p{N}_@.-])@([a-z0-9-]+)(?![\p{L}\p{N}_-])/giu)) {
        const definition = repository.findInstalled(workspaceId, name.toLowerCase())
        if (definition) return definition
      }
    },
  }
}

export type AgentLibraryService = ReturnType<typeof createAgentLibraryService>
