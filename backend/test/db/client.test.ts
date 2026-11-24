import { expect, test } from 'vitest'
import { openDatabase } from '../../src/db/client.js'

test('opens SQLite with foreign key enforcement enabled', () => {
  const database = openDatabase(':memory:')
  try {
    expect(database.pragma('foreign_keys', { simple: true })).toBe(1)
  } finally {
    database.close()
  }
})
