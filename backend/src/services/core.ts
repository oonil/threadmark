import { randomBytes } from 'node:crypto'
import type Database from 'better-sqlite3'
import { nanoid } from 'nanoid'

type Channel = { id: string; name: string; createdAt: string }
type Message = {
  id: string
  channelId: string
  parentId: string | null
  author: 'you' | `agent:${string}`
  body: string
  status: 'done' | 'pending' | 'error'
  createdAt: string
  replyCount: number
}

export class AppError extends Error {
  constructor(readonly code: 'NOT_FOUND' | 'BAD_REQUEST', message: string) {
    super(message)
  }
}

const id = () => nanoid(12)
const now = () => new Date().toISOString()

export function createCore(database: Database.Database) {
  const findWorkspace = database.prepare<[string], { id: string }>(
    'SELECT id FROM workspaces WHERE key = ?',
  )
  const findChannel = database.prepare<[string, string]>(
    'SELECT id FROM channels WHERE workspace_id = ? AND id = ?',
  )
  const findRoot = database.prepare<[string, string]>(
    'SELECT id FROM messages WHERE channel_id = ? AND id = ? AND parent_id IS NULL',
  )

  function checkParent(channelId: string, parentId: string | null) {
    if (parentId !== null && !findRoot.get(channelId, parentId)) {
      throw new AppError('BAD_REQUEST', 'Thread parent must be a channel message')
    }
  }

  return {
    createWorkspace() {
      const key = randomBytes(24).toString('base64url')
      database.prepare('INSERT INTO workspaces (id, key, created_at) VALUES (?, ?, ?)')
        .run(id(), key, now())
      return { key }
    },
    workspaceId(key: string) {
      const workspace = findWorkspace.get(key)
      if (!workspace) throw new AppError('NOT_FOUND', 'Workspace not found')
      return workspace.id
    },
    checkChannel(workspaceId: string, channelId: string) {
      if (!findChannel.get(workspaceId, channelId)) {
        throw new AppError('NOT_FOUND', 'Channel not found')
      }
    },
    listChannels(workspaceId: string) {
      return database.prepare<[string], Channel>(`
        SELECT id, name, created_at AS createdAt FROM channels
        WHERE workspace_id = ? ORDER BY created_at, rowid
      `).all(workspaceId)
    },
    createChannel(workspaceId: string, name: string): Channel {
      const channel = { id: id(), name, createdAt: now() }
      const result = database.prepare(`
        INSERT INTO channels (id, workspace_id, name, created_at)
        VALUES (?, ?, ?, ?) ON CONFLICT(workspace_id, name) DO NOTHING
      `).run(channel.id, workspaceId, name, channel.createdAt)
      if (!result.changes) throw new AppError('BAD_REQUEST', 'Channel name already exists')
      return channel
    },
    listMessages(channelId: string, parentId: string | null) {
      checkParent(channelId, parentId)
      return database.prepare<[string, string | null], Message>(`
        SELECT m.id, m.channel_id AS channelId, m.parent_id AS parentId,
          m.author, m.body, m.status, m.created_at AS createdAt,
          (SELECT COUNT(*) FROM messages AS r WHERE r.channel_id = m.channel_id AND r.parent_id = m.id)
            AS replyCount
        FROM messages AS m WHERE m.channel_id = ? AND m.parent_id IS ?
        ORDER BY m.created_at, m.rowid
      `).all(channelId, parentId)
    },
    createMessage(channelId: string, parentId: string | null, body: string): Message {
      checkParent(channelId, parentId)
      const message = {
        id: id(), channelId, parentId, body, author: 'you', status: 'done', createdAt: now(),
        replyCount: 0,
      } satisfies Message
      database.prepare(`
        INSERT INTO messages (id, channel_id, parent_id, author, body, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(message.id, channelId, parentId, message.author, body, message.status, message.createdAt)
      return message
    },
  }
}
