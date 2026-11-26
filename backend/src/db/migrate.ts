import { readFileSync } from 'node:fs'
import type Database from 'better-sqlite3'
import { defaultChannelDescription, defaultChannelName } from '../shared/default-channel.js'
import { createId } from '../shared/ids.js'

export function migrateDatabase(database: Database.Database) {
  const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')
  const legacyNames = database.prepare<[], { origin: string }>("PRAGMA index_list('channels')")
    .all().some(({ origin }) => origin === 'u')
  const migrate = database.transaction(() => {
    database.exec(schema)
    const columns = database.prepare<[], { name: string }>('PRAGMA table_info(channels)').all()
    if (!columns.some(({ name }) => name === 'description')) {
      database.exec('ALTER TABLE channels ADD COLUMN description TEXT')
    }
    for (const table of ['channels', 'messages']) {
      const fields = database.prepare<[], { name: string }>(`PRAGMA table_info(${table})`).all()
      if (!fields.some(({ name }) => name === 'deleted_at')) {
        database.exec(`ALTER TABLE ${table} ADD COLUMN deleted_at TEXT`)
      }
    }
    if (legacyNames) {
      // SQLite cannot drop the index created by a table-level UNIQUE constraint.
      database.exec(`
        CREATE TABLE channels_new (
          id TEXT PRIMARY KEY NOT NULL,
          workspace_id TEXT NOT NULL REFERENCES workspaces(id),
          name TEXT NOT NULL,
          description TEXT,
          deleted_at TEXT,
          created_at TEXT NOT NULL
        );
        INSERT INTO channels_new (rowid, id, workspace_id, name, description, deleted_at, created_at)
          SELECT rowid, id, workspace_id, name, description, deleted_at, created_at FROM channels;
        DROP TABLE channels;
        ALTER TABLE channels_new RENAME TO channels;
      `)
      database.exec(schema)
      if (database.prepare('PRAGMA foreign_key_check').get()) {
        throw new Error('Channel name migration would leave broken references')
      }
    }
    database.exec(`
      CREATE UNIQUE INDEX IF NOT EXISTS active_channel_names
      ON channels (workspace_id, name) WHERE deleted_at IS NULL
    `)
    if (!database.prepare<[], { name: string }>('PRAGMA table_info(messages)').all()
      .some(({ name }) => name === 'meta_json')) {
      database.exec('ALTER TABLE messages ADD COLUMN meta_json TEXT')
    }
    const runColumns = database.prepare<[], { name: string }>('PRAGMA table_info(agent_runs)').all()
    if (!runColumns.some(({ name }) => name === 'base_prompt')) {
      database.exec('ALTER TABLE agent_runs ADD COLUMN base_prompt TEXT')
    }
    if (!runColumns.some(({ name }) => name === 'mode')) {
      database.exec("ALTER TABLE agent_runs ADD COLUMN mode TEXT NOT NULL DEFAULT 'mock'")
    }
    if (!runColumns.some(({ name }) => name === 'model')) {
      database.exec('ALTER TABLE agent_runs ADD COLUMN model TEXT')
    }
    if (!runColumns.some(({ name }) => name === 'context_json')) {
      database.exec('ALTER TABLE agent_runs ADD COLUMN context_json TEXT')
    }
    if (!runColumns.some(({ name }) => name === 'steps_json')) {
      database.exec("ALTER TABLE agent_runs ADD COLUMN steps_json TEXT NOT NULL DEFAULT '[]'")
    }
    if (!runColumns.some(({ name }) => name === 'started_at')) {
      database.exec('ALTER TABLE agent_runs ADD COLUMN started_at INTEGER')
    }
    if (!runColumns.some(({ name }) => name === 'settings_json')) {
      database.exec('ALTER TABLE agent_runs ADD COLUMN settings_json TEXT')
    }
    const singleRun = database.prepare(`
      SELECT 1 FROM pragma_index_list('agent_runs') i JOIN pragma_index_info(i.name) c
      WHERE i.[unique] = 1 GROUP BY i.name HAVING COUNT(*) = 1 AND MAX(c.name) = 'trigger_message_id'
    `).get()
    if (singleRun) {
      // Keep row IDs because the queue uses them to preserve submission order.
      const columns = 'rowid, id, workspace_id, trigger_message_id, reply_message_id, agent, base_prompt, ' +
        'mode, model, context_json, settings_json, steps_json, started_at, status, admitted, client_hash, created_at'
      database.exec('ALTER TABLE agent_runs RENAME TO agent_runs_legacy')
      database.exec(schema)
      database.exec(`
        INSERT INTO agent_runs (${columns}) SELECT ${columns} FROM agent_runs_legacy;
        DROP TABLE agent_runs_legacy;
      `)
      database.exec(schema)
    }
    const agentColumns = database.prepare<[], { name: string; notnull: number }>('PRAGMA table_info(agents)').all()
    if (agentColumns.some(({ name, notnull }) => name === 'library_slug' && notnull)) {
      database.exec('ALTER TABLE agents RENAME TO agents_legacy')
      database.exec(schema)
      database.exec(`INSERT INTO agents (workspace_id, slug, library_slug, display_name, description, base_prompt, mode)
        SELECT workspace_id, slug, library_slug, display_name, description, base_prompt, mode FROM agents_legacy;
        DROP TABLE agents_legacy;`)
    }

    if (!database.prepare<[], { name: string }>('PRAGMA table_info(agents)').all()
      .some(({ name }) => name === 'settings_json')) {
      database.exec('ALTER TABLE agents ADD COLUMN settings_json TEXT')
    }

    if (database.pragma('user_version', { simple: true }) === 0) {
      database.prepare(`
        INSERT INTO agents_library (slug, display_name, description, base_prompt, mode)
        VALUES ('mock', 'Mock', 'Test the Fly Sprite workflow with a deterministic thread reply.', ?, 'mock')
        ON CONFLICT(slug) DO NOTHING
      `).run('Return a deterministic mock reply using the supplied thread context. Do not fetch pages or call a model.')
      database.pragma('user_version = 1')
    }

    const mockDescription = 'Send a quick test message through Pi and the configured model.'
    const oldMockDescription = 'Test the Fly Sprite workflow with a deterministic thread reply.'
    database.prepare("UPDATE agents_library SET description = ? WHERE slug = 'mock' AND description = ?")
      .run(mockDescription, oldMockDescription)
    database.prepare("UPDATE agents SET description = ? WHERE library_slug = 'mock' AND description = ?")
      .run(mockDescription, oldMockDescription)

    const missingDefaults = database.prepare<[string], { id: string }>(`
      SELECT id FROM workspaces AS w WHERE NOT EXISTS (
        SELECT 1 FROM channels WHERE workspace_id = w.id AND name = ?
      )
    `)
    const insertDefault = database.prepare(`
      INSERT INTO channels (id, workspace_id, name, description, created_at) VALUES (?, ?, ?, ?, ?)
    `)
    database.prepare('UPDATE channels SET description = ? WHERE name = ? AND description IS NOT ?').run(
      defaultChannelDescription, defaultChannelName, defaultChannelDescription,
    )
    const createdAt = new Date().toISOString()
    for (const workspace of missingDefaults.all(defaultChannelName)) {
      insertDefault.run(createId(), workspace.id, defaultChannelName, defaultChannelDescription, createdAt)
    }
  })

  const restoreForeignKeys = legacyNames && database.pragma('foreign_keys', { simple: true }) === 1
  if (restoreForeignKeys) database.pragma('foreign_keys = OFF')
  try {
    migrate.immediate()
  } finally {
    if (restoreForeignKeys) database.pragma('foreign_keys = ON')
  }
}
