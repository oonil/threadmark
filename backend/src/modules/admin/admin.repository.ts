import type Database from 'better-sqlite3'

export function createAdminRepository(database: Database.Database) {
  return {
    resetWorkspaces: database.transaction(() => {
      const trigger = database.prepare<[], { sql: string }>(
        "SELECT sql FROM sqlite_master WHERE type = 'trigger' AND name = 'protect_default_channel'",
      ).get()
      database.exec(`
        DROP TRIGGER IF EXISTS protect_default_channel;
        DELETE FROM files;
        DELETE FROM agent_runs;
        DELETE FROM messages;
        DELETE FROM agents;
        DELETE FROM channels;
        DELETE FROM workspaces;
      `)
      if (trigger) database.exec(trigger.sql)
    }),
  }
}
