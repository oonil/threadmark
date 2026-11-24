import { mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import Database from 'better-sqlite3'

export function openDatabase(path: string): Database.Database {
  const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')
  if (path !== ':memory:') {
    mkdirSync(dirname(path), { recursive: true })
  }

  const database = new Database(path)
  try {
    database.pragma('foreign_keys = ON')
    database.exec(schema)
    return database
  } catch (error) {
    database.close()
    throw error
  }
}
