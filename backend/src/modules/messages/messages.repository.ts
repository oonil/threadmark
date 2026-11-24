import type Database from 'better-sqlite3'
import type { Message } from '../../shared/types.js'

export function createMessagesRepository(database: Database.Database) {
  const findRoot = database.prepare<[string, string]>(
    'SELECT id FROM messages WHERE channel_id = ? AND id = ? AND parent_id IS NULL',
  )
  const list = database.prepare<[string, string | null], Message>(`
    SELECT m.id, m.channel_id AS channelId, m.parent_id AS parentId,
      m.author, m.body, m.status, m.created_at AS createdAt,
      (SELECT COUNT(*) FROM messages AS r WHERE r.channel_id = m.channel_id AND r.parent_id = m.id)
        AS replyCount
    FROM messages AS m WHERE m.channel_id = ? AND m.parent_id IS ?
    ORDER BY m.created_at, m.rowid
  `)
  const insert = database.prepare(`
    INSERT INTO messages (id, channel_id, parent_id, author, body, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `)

  return {
    findRoot: (channelId: string, parentId: string) => findRoot.get(channelId, parentId),
    list: (channelId: string, parentId: string | null) => list.all(channelId, parentId),
    insert(message: Message) {
      const { id, channelId, parentId, author, body, status, createdAt } = message
      insert.run(id, channelId, parentId, author, body, status, createdAt)
    },
  }
}
