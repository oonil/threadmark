import { expect, test } from 'vitest'
import { openDatabase } from '../../src/db/client.js'
import { migrateDatabase } from '../../src/db/migrate.js'
import { defaultChannelDescription } from '../../src/shared/default-channel.js'

test('opens SQLite with foreign key enforcement enabled', () => {
  const database = openDatabase(':memory:')
  try {
    expect(database.pragma('foreign_keys', { simple: true })).toBe(1)
  } finally {
    database.close()
  }
})

test('backfills the protected default without replacing existing channels', () => {
  const database = openDatabase(':memory:')
  try {
    database.exec(`
      ALTER TABLE channels DROP COLUMN description;
      INSERT INTO workspaces (id, key, created_at) VALUES ('legacy', 'legacy-key', '2026-01-01');
      INSERT INTO channels (id, workspace_id, name, created_at)
      VALUES ('notes-id', 'legacy', 'notes', '2026-01-01');
    `)
    migrateDatabase(database)
    const list = database.prepare('SELECT id, name, description FROM channels ORDER BY name')
    const channels = list.all()
    expect(channels).toEqual([{ id: 'notes-id', name: 'notes', description: null }, {
      id: expect.stringMatching(/^[A-Za-z0-9_-]{12}$/), name: 'unsorted', description: defaultChannelDescription,
    }])
    database.exec("UPDATE channels SET description = 'Old custom description' WHERE name = 'unsorted'")
    migrateDatabase(database)
    expect(list.all()).toEqual(channels)
    expect(() => database.exec("DELETE FROM channels WHERE name = 'unsorted'")).toThrow('cannot be deleted')
  } finally {
    database.close()
  }
})
