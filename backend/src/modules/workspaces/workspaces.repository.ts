import type Database from 'better-sqlite3'

export function createWorkspacesRepository(database: Database.Database) {
  const findByKey = database.prepare<[string], { id: string }>(
    'SELECT id FROM workspaces WHERE key = ?',
  )
  const insert = database.prepare<[string, string, string]>(
    'INSERT INTO workspaces (id, key, created_at) VALUES (?, ?, ?)',
  )
  const findSprite = database.prepare<[string], { name: string | null }>(
    'SELECT sprite_name AS name FROM workspaces WHERE id = ?',
  )
  const countSprites = database.prepare<[], { count: number }>(
    'SELECT COUNT(*) AS count FROM workspaces WHERE sprite_name IS NOT NULL',
  )
  const reserveSprite = database.prepare<[string, string]>(
    'UPDATE workspaces SET sprite_name = ? WHERE id = ? AND sprite_name IS NULL',
  )

  return {
    transaction: (operation: () => void) => database.transaction(operation)(),
    findByKey: (key: string) => findByKey.get(key),
    insert: (id: string, key: string, createdAt: string) => insert.run(id, key, createdAt),
    findSprite: (id: string) => findSprite.get(id)?.name,
    countSprites: () => countSprites.get()!.count,
    reserveSprite: (id: string, name: string) => reserveSprite.run(name, id),
  }
}
