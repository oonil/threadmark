import { AppError } from '../../shared/errors.js'
import type { AgentInfo, AgentSettings } from '../../shared/types.js'
import { readAgentSettings } from './agent-settings.js'
import type { AgentDefinition, AgentLibraryRepository } from './agent-library.repository.js'

export function createAgentLibraryService(repository: AgentLibraryRepository, runnerReady: boolean, piModel?: string) {
  function describe({ name, displayName, description, mode, settingsJson }: AgentDefinition): AgentInfo {
    if (mode === 'pi') return { name, displayName, description, mode, settings: readAgentSettings(settingsJson), available: runnerReady && Boolean(piModel) }
    return { name, displayName, description, available: runnerReady && mode === 'mock' }
  }

  return {
    installDefaults: repository.installDefaults,
    templates: repository.listTemplates,
    installed: (workspaceId: string) => repository.listInstalled(workspaceId).map(describe),
    prompt(workspaceId: string, slug: string) {
      const definition = repository.findInstalled(workspaceId, slug)
      if (!definition) throw new AppError('NOT_FOUND', 'Agent not found')
      return { basePrompt: definition.basePrompt }
    },
    create(workspaceId: string, { settings, ...input }: Omit<AgentDefinition, 'mode' | 'settingsJson'> & { settings?: AgentSettings }) {
      const agent = { ...input, mode: 'pi', settingsJson: settings ? JSON.stringify(settings) : null }
      if (!repository.create(workspaceId, agent)) throw new AppError('BAD_REQUEST', 'That mention name is already in use or reserved')
      return describe(agent)
    },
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
      const agents = new Map<string, AgentDefinition>()
      for (const [, name] of text.matchAll(/(?<![\p{L}\p{N}_@.-])@([a-z0-9-]+)(?![\p{L}\p{N}_-])/giu)) {
        const slug = name.toLowerCase()
        if (agents.has(slug)) continue
        const definition = repository.findInstalled(workspaceId, slug)
        if (definition) agents.set(slug, definition)
      }
      return [...agents.values()]
    },
  }
}

export type AgentLibraryService = ReturnType<typeof createAgentLibraryService>
