import type Database from 'better-sqlite3'
import { defaultChannelName } from '../../shared/default-channel.js'
import type { Channel } from '../../shared/types.js'

export function createChannelsRepository(database: Database.Database) {
  const findById = database.prepare<[string, string]>(
    'SELECT id FROM channels WHERE workspace_id = ? AND id = ?',
  )
  const list = database.prepare<[string, string], Channel>(`
    SELECT id, name, created_at AS createdAt FROM channels
    WHERE workspace_id = ? ORDER BY (name = ?) DESC, created_at, rowid
  `)
  const insert = database.prepare<[string, string, string, string]>(`
    INSERT INTO channels (id, workspace_id, name, created_at)
    VALUES (?, ?, ?, ?) ON CONFLICT(workspace_id, name) DO NOTHING
  `)

  return {
    findById: (workspaceId: string, channelId: string) => findById.get(workspaceId, channelId),
    list: (workspaceId: string) => list.all(workspaceId, defaultChannelName),
    insert: (workspaceId: string, channel: Channel) =>
      insert.run(channel.id, workspaceId, channel.name, channel.createdAt).changes,
  }
}
