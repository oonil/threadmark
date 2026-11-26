import type Database from 'better-sqlite3'
import type { AgentInfo, AgentTemplate } from '../../shared/types.js'

import { defaultAgents } from './default-agents.js'

export type AgentDefinition = Omit<AgentInfo, 'available' | 'mode' | 'settings'> & { basePrompt: string; mode: string; settingsJson: string | null }

export function createAgentLibraryRepository(database: Database.Database) {
  const listTemplates = database.prepare<[string], Omit<AgentTemplate, 'installed'> & { installed: number }>(`
    SELECT l.slug AS name, l.display_name AS displayName, l.description, a.slug IS NOT NULL AS installed
    FROM agents_library AS l
    LEFT JOIN agents AS a ON a.workspace_id = ? AND a.slug = l.slug
    ORDER BY CASE l.slug WHEN 'uncle' THEN 0 WHEN 'reader' THEN 1 ELSE 2 END, l.display_name, l.slug
  `)
  const listInstalled = database.prepare<[string], AgentDefinition>(`
    SELECT slug AS name, display_name AS displayName, description, base_prompt AS basePrompt, mode, settings_json AS settingsJson
    FROM agents WHERE workspace_id = ? ORDER BY CASE slug WHEN 'uncle' THEN 0 WHEN 'reader' THEN 1 ELSE 2 END, display_name, slug
  `)
  const findInstalled = database.prepare<[string, string], AgentDefinition>(`
    SELECT slug AS name, display_name AS displayName, description, base_prompt AS basePrompt, mode, settings_json AS settingsJson
    FROM agents WHERE workspace_id = ? AND slug = ?
  `)
  const install = database.prepare<[string, string]>(`
    INSERT INTO agents (workspace_id, slug, library_slug, display_name, description, base_prompt, mode, settings_json)
    SELECT ?, slug, slug, display_name, description, base_prompt, mode, settings_json
    FROM agents_library WHERE slug = ?
    ON CONFLICT(workspace_id, slug) DO NOTHING
  `)
  const create = database.prepare<AgentDefinition & { workspaceId: string }>(`
    INSERT INTO agents (workspace_id, slug, display_name, description, base_prompt, mode, settings_json)
    SELECT @workspaceId, @name, @displayName, @description, @basePrompt, @mode, @settingsJson
    WHERE NOT EXISTS (SELECT 1 FROM agents_library WHERE slug = @name)
    ON CONFLICT(workspace_id, slug) DO NOTHING
  `)

  const defaultSlugs = defaultAgents.map(({ name }) => name)
  const installDefaults = database.prepare<[...string[], string | null, string | null]>(`
    INSERT INTO agents (workspace_id, slug, library_slug, display_name, description, base_prompt, mode, settings_json)
    SELECT w.id, l.slug, l.slug, l.display_name, l.description, l.base_prompt, l.mode, l.settings_json
    FROM workspaces w CROSS JOIN agents_library l
    WHERE l.slug IN (${defaultSlugs.map(() => '?').join(', ')}) AND (? IS NULL OR w.id = ?)
    ON CONFLICT(workspace_id, slug) DO UPDATE SET
      library_slug = excluded.library_slug, display_name = excluded.display_name,
      description = excluded.description, base_prompt = excluded.base_prompt, mode = excluded.mode,
      settings_json = excluded.settings_json
    WHERE agents.library_slug IS NOT excluded.library_slug OR agents.base_prompt IS NOT excluded.base_prompt
  `)
  const seed = database.prepare<AgentDefinition>(`
    INSERT INTO agents_library (slug, display_name, description, base_prompt, mode, settings_json)
    VALUES (@name, @displayName, @description, @basePrompt, @mode, @settingsJson)
    ON CONFLICT(slug) DO UPDATE SET display_name = excluded.display_name, description = excluded.description,
      base_prompt = excluded.base_prompt, mode = excluded.mode, settings_json = excluded.settings_json
  `)

  return {
    seedDefaults() {
      database.exec(`
        DELETE FROM agents WHERE library_slug IN ('mock', 'ask');
        DELETE FROM agents_library WHERE slug IN ('mock', 'ask');
      `)
      for (const { settings, ...agent } of defaultAgents) seed.run({ ...agent, mode: 'pi', settingsJson: JSON.stringify(settings) })
      installDefaults.run(...defaultSlugs, null, null)
    },
    installDefaults: (workspaceId: string) => installDefaults.run(...defaultSlugs, workspaceId, workspaceId),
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
