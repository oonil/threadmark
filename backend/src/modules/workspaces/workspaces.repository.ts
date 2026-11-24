import type Database from 'better-sqlite3'

export function createWorkspacesRepository(database: Database.Database) {
  const findByKey = database.prepare<[string], { id: string }>(
    'SELECT id FROM workspaces WHERE key = ?',
  )
  const insert = database.prepare<[string, string, string]>(
    'INSERT INTO workspaces (id, key, created_at) VALUES (?, ?, ?)',
  )

  return {
    transaction: (operation: () => void) => database.transaction(operation)(),
    findByKey: (key: string) => findByKey.get(key),
    insert: (id: string, key: string, createdAt: string) => insert.run(id, key, createdAt),
  }
}
