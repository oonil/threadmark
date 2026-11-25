import type Database from 'better-sqlite3'
import { defaultChannelName } from '../../shared/default-channel.js'
import type { Channel } from '../../shared/types.js'

export function createChannelsRepository(database: Database.Database) {
  const findById = database.prepare<[string, string], Channel>(
    'SELECT id, name, description, created_at AS createdAt FROM channels WHERE workspace_id = ? AND id = ? AND deleted_at IS NULL',
  )
  const list = database.prepare<[string, string], Channel>(`
    SELECT id, name, description, created_at AS createdAt FROM channels
    WHERE workspace_id = ? AND deleted_at IS NULL ORDER BY (name = ?) DESC, created_at, rowid
  `)
  const insert = database.prepare<[string, string, string, string | null, string]>(`
    INSERT INTO channels (id, workspace_id, name, description, created_at)
    VALUES (?, ?, ?, ?, ?) ON CONFLICT(workspace_id, name) WHERE deleted_at IS NULL DO NOTHING
  `)
  const update = database.prepare<[string, string | null, string, string]>(`
    UPDATE OR IGNORE channels SET name = ?, description = ? WHERE workspace_id = ? AND id = ? AND deleted_at IS NULL
  `)

  const remove = database.prepare<[string, string, string]>(`
    UPDATE channels SET deleted_at = ? WHERE workspace_id = ? AND id = ? AND deleted_at IS NULL
  `)

  return {
    findById: (workspaceId: string, channelId: string) => findById.get(workspaceId, channelId),
    list: (workspaceId: string) => list.all(workspaceId, defaultChannelName),
    insert: (workspaceId: string, channel: Channel) =>
      insert.run(channel.id, workspaceId, channel.name, channel.description, channel.createdAt).changes,
    update: (workspaceId: string, channel: Channel) =>
      update.run(channel.name, channel.description, workspaceId, channel.id).changes,
    remove: (workspaceId: string, channelId: string, deletedAt: string) => remove.run(deletedAt, workspaceId, channelId),
    transaction: <T>(operation: () => T) => database.transaction(operation).immediate(),
  }
}
