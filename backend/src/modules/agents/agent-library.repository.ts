import type Database from 'better-sqlite3'
import type { AgentInfo, AgentTemplate } from '../../shared/types.js'

export type AgentDefinition = Omit<AgentInfo, 'available' | 'mode' | 'settings'> & { basePrompt: string; mode: string; settingsJson: string | null }

export function createAgentLibraryRepository(database: Database.Database) {
  const listTemplates = database.prepare<[string], Omit<AgentTemplate, 'installed'> & { installed: number }>(`
    SELECT l.slug AS name, l.display_name AS displayName, l.description, a.slug IS NOT NULL AS installed
    FROM agents_library AS l
    LEFT JOIN agents AS a ON a.workspace_id = ? AND a.slug = l.slug
    ORDER BY l.display_name, l.slug
  `)
  const listInstalled = database.prepare<[string], AgentDefinition>(`
    SELECT slug AS name, display_name AS displayName, description, base_prompt AS basePrompt, mode, settings_json AS settingsJson
    FROM agents WHERE workspace_id = ? ORDER BY display_name, slug
  `)
  const findInstalled = database.prepare<[string, string], AgentDefinition>(`
    SELECT slug AS name, display_name AS displayName, description, base_prompt AS basePrompt, mode, settings_json AS settingsJson
    FROM agents WHERE workspace_id = ? AND slug = ?
  `)
  const install = database.prepare<[string, string]>(`
    INSERT INTO agents (workspace_id, slug, library_slug, display_name, description, base_prompt, mode)
    SELECT ?, slug, slug, display_name, description, base_prompt, mode
    FROM agents_library WHERE slug = ?
    ON CONFLICT(workspace_id, slug) DO NOTHING
  `)
  const create = database.prepare<AgentDefinition & { workspaceId: string }>(`
    INSERT INTO agents (workspace_id, slug, display_name, description, base_prompt, mode, settings_json)
    SELECT @workspaceId, @name, @displayName, @description, @basePrompt, @mode, @settingsJson
    WHERE NOT EXISTS (SELECT 1 FROM agents_library WHERE slug = @name)
    ON CONFLICT(workspace_id, slug) DO NOTHING
  `)

  return {
    listTemplates: (workspaceId: string): AgentTemplate[] =>
      listTemplates.all(workspaceId).map(({ installed, ...template }) => ({ ...template, installed: Boolean(installed) })),
    listInstalled: (workspaceId: string) => listInstalled.all(workspaceId),
    findInstalled: (workspaceId: string, slug: string) => findInstalled.get(workspaceId, slug),
    install: (workspaceId: string, slug: string) => install.run(workspaceId, slug).changes === 1,
    create: (workspaceId: string, definition: AgentDefinition) => create.run({ workspaceId, ...definition }).changes === 1,
    transaction: <T>(operation: () => T) => database.transaction(operation).immediate(),
  }
}

export type AgentLibraryRepository = ReturnType<typeof createAgentLibraryRepository>
