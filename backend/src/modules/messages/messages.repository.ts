import type Database from 'better-sqlite3'
import type { AgentMode, AgentReplyMeta, Attachment, Message, RunStatus } from '../../shared/types.js'

type MessageRow = Omit<Message, 'runStatus' | 'runMode' | 'meta'> & { runStatus: RunStatus | null; runMode: AgentMode | null; metaJson: string | null }

export function createMessagesRepository(database: Database.Database) {
  const findRoot = database.prepare<[string, string], { body: string }>(
    'SELECT body FROM messages WHERE channel_id = ? AND id = ? AND parent_id IS NULL AND deleted_at IS NULL',
  )
  const list = database.prepare<[string, string | null], MessageRow>(`
    SELECT m.id, m.channel_id AS channelId, m.parent_id AS parentId,
      m.author, m.body, m.meta_json AS metaJson, m.status, m.created_at AS createdAt, ar.status AS runStatus, ar.mode AS runMode,
      (SELECT COUNT(*) FROM messages AS r WHERE r.channel_id = m.channel_id AND r.parent_id = m.id AND r.deleted_at IS NULL)
        AS replyCount
    FROM messages AS m LEFT JOIN agent_runs AS ar ON ar.reply_message_id = m.id
    WHERE m.channel_id = ? AND m.parent_id IS ? AND m.deleted_at IS NULL
    ORDER BY m.created_at, m.rowid
  `)
  const attachments = database.prepare<[string], Attachment>(
    "SELECT id, filename, size FROM files WHERE message_id = ? AND state = 'ready' ORDER BY rowid",
  )
  const insert = database.prepare(`
    INSERT INTO messages (id, channel_id, parent_id, author, body, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `)
  const finish = database.prepare<[string, 'done' | 'error', string | null, string]>(
    'UPDATE messages SET body = ?, status = ?, meta_json = ? WHERE id = ? AND status = \'pending\'',
  )
  const recent = database.prepare<[string, string, string], { body: string }>(`
    SELECT body FROM messages
    WHERE channel_id = ? AND parent_id = ? AND author = 'you' AND deleted_at IS NULL
      AND rowid < (SELECT rowid FROM messages WHERE id = ?)
    ORDER BY rowid DESC LIMIT 8
  `)

  const remove = database.prepare<[string, string, string]>(`
    UPDATE messages AS m SET deleted_at = ?
    WHERE m.channel_id = ? AND m.id = ? AND m.deleted_at IS NULL
      AND (m.parent_id IS NULL OR EXISTS (
        SELECT 1 FROM messages root WHERE root.id = m.parent_id AND root.deleted_at IS NULL
      ))
  `)

  return {
    remove: (channelId: string, messageId: string, deletedAt: string) => remove.run(deletedAt, channelId, messageId).changes,
    findRoot: (channelId: string, parentId: string) => findRoot.get(channelId, parentId),
    list: (channelId: string, parentId: string | null): Message[] =>
      list.all(channelId, parentId).map(({ runStatus, runMode, metaJson, ...message }) => ({
        ...message,
        ...(() => {
          const files = attachments.all(message.id)
          return files.length ? { attachments: files } : {}
        })(),
        ...(runStatus && runMode ? { runStatus, runMode } : {}),
        ...(metaJson ? { meta: JSON.parse(metaJson) as AgentReplyMeta } : {}),
      })),
    recent: (channelId: string, threadId: string, triggerId: string) =>
      recent.all(channelId, threadId, triggerId).reverse().map(({ body }) => body.slice(0, 1000)),
    finish: (id: string, status: 'done' | 'error', body: string, meta?: AgentReplyMeta) =>
      finish.run(body, status, meta ? JSON.stringify(meta) : null, id),
    insert(message: Message) {
      const { id, channelId, parentId, author, body, status, createdAt } = message
      insert.run(id, channelId, parentId, author, body, status, createdAt)
    },
  }
}
