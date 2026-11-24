import { readFileSync } from 'node:fs'
import type Database from 'better-sqlite3'
import { defaultChannelDescription, defaultChannelName } from '../shared/default-channel.js'
import { createId } from '../shared/ids.js'

export function migrateDatabase(database: Database.Database) {
  const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')
  database.transaction(() => {
    database.exec(schema)
    const columns = database.prepare<[], { name: string }>('PRAGMA table_info(channels)').all()
    if (!columns.some(({ name }) => name === 'description')) {
      database.exec('ALTER TABLE channels ADD COLUMN description TEXT')
    }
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
  }).immediate()
}
