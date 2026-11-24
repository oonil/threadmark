import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import Database from 'better-sqlite3'
import { migrateDatabase } from './migrate.js'

export function openDatabase(path: string): Database.Database {
  if (path !== ':memory:') {
    mkdirSync(dirname(path), { recursive: true })
  }

  const database = new Database(path)
  try {
    database.pragma('foreign_keys = ON')
    migrateDatabase(database)
    return database
  } catch (error) {
    database.close()
    throw error
  }
}
