import type Database from 'better-sqlite3'
import type { Attachment } from '../../shared/types.js'

export type StoredFile = Attachment & {
  workspaceId: string
  channelId: string
  storageKey: string
  uploader: 'user' | 'agent'
  state: 'pending' | 'ready' | 'discarded'
  clientHash: string | null
  createdAt: number
  expiresAt: number
}

export function createFilesRepository(db: Database.Database) {
  const columns = `f.id, f.filename, f.size, f.workspace_id AS workspaceId, f.channel_id AS channelId,
    f.storage_key AS storageKey, f.uploader, f.state, f.client_hash AS clientHash,
    f.created_at AS createdAt, f.expires_at AS expiresAt`
  const visible = `FROM files f JOIN messages m ON m.id = f.message_id
    JOIN channels c ON c.id = f.channel_id LEFT JOIN messages root ON root.id = m.parent_id
    WHERE f.workspace_id = ? AND f.channel_id = ? AND f.state = 'ready' AND c.deleted_at IS NULL
      AND m.deleted_at IS NULL AND (m.parent_id IS NULL OR root.deleted_at IS NULL)`
  const draft = db.prepare<[string, string, string], StoredFile>(
    `SELECT ${columns} FROM files f WHERE f.workspace_id = ? AND f.channel_id = ? AND f.id = ? AND f.message_id IS NULL`,
  )
  const download = db.prepare<[string, string, string], StoredFile>(`SELECT ${columns} ${visible} AND f.id = ?`)
  const thread = db.prepare<[string, string, string, string], StoredFile>(
    `SELECT ${columns} ${visible} AND (m.id = ? OR m.parent_id = ?) ORDER BY (m.parent_id IS NULL) DESC, m.rowid DESC, f.rowid DESC LIMIT 12`,
  )
  const insert = db.prepare<StoredFile>(`INSERT INTO files
    (id, workspace_id, channel_id, storage_key, filename, size, uploader, state, client_hash, created_at, expires_at)
    VALUES (@id,@workspaceId,@channelId,@storageKey,@filename,@size,@uploader,@state,@clientHash,@createdAt,@expiresAt)`)
  const usage = db.prepare<[string], { workspace: number; total: number }>(
    'SELECT COALESCE(SUM(CASE WHEN workspace_id = ? THEN size ELSE 0 END), 0) AS workspace, COALESCE(SUM(size), 0) AS total FROM files',
  )
  const perWorkspace = db.prepare<[string, number], { count: number }>(
    "SELECT COUNT(*) AS count FROM files WHERE workspace_id = ? AND created_at >= ? AND uploader = 'user'",
  )
  const perClient = db.prepare<[string, number], { count: number }>(
    'SELECT COUNT(*) AS count FROM files WHERE client_hash = ? AND created_at >= ?',
  )
  const markReady = db.prepare<[number, string, number]>(
    "UPDATE files SET state = 'ready', expires_at = ? WHERE id = ? AND state = 'pending' AND message_id IS NULL AND expires_at > ?",
  )
  const discard = db.prepare<[number, string]>("UPDATE files SET state = 'discarded', expires_at = ? WHERE id = ? AND message_id IS NULL")
  const attach = db.prepare<[string, string, number]>(
    "UPDATE files SET message_id = ? WHERE id = ? AND state = 'ready' AND message_id IS NULL AND expires_at > ?",
  )
  const expired = db.prepare<[number], { id: string; storageKey: string }>(
    `SELECT id, storage_key AS storageKey FROM files
      WHERE message_id IS NULL AND expires_at + CASE WHEN state = 'ready' THEN 0 ELSE 60000 END <= ? LIMIT 50`,
  )
  const purge = db.prepare<[string, number]>('DELETE FROM files WHERE id = ? AND message_id IS NULL AND expires_at <= ?')

  return {
    resetFiles: () => db.prepare<[], { storageKey: string }>('SELECT storage_key AS storageKey FROM files').all(),
    hasLiveUploadUrls: () => Boolean(db.prepare<[number], { count: number }>(
      "SELECT COUNT(*) AS count FROM files WHERE uploader = 'user' AND created_at + 360000 > ?",
    ).get(Date.now())!.count),
    transaction: <T>(operation: () => T) => db.transaction(operation).immediate(),
    draft, download, thread, insert, usage, perWorkspace, perClient, markReady, discard, attach, expired, purge,
  }
}
