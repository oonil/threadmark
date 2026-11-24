import { readFileSync } from 'node:fs'
import type Database from 'better-sqlite3'

export function migrateDatabase(database: Database.Database) {
  const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')
  database.exec(schema)
}
