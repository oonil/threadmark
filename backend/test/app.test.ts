import { expect, test } from 'vitest'
import { app } from '../src/app.js'
import { openDatabase } from '../src/db/index.js'

test('health endpoint returns the contract response', async () => {
  const response = await app.request('/api/health')
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ ok: true })
})

test('opens SQLite with foreign key enforcement enabled', () => {
  const database = openDatabase(':memory:')
  try {
    expect(database.pragma('foreign_keys', { simple: true })).toBe(1)
  } finally {
    database.close()
  }
})

test('unknown routes return the contract error format', async () => {
  const response = await app.request('/api/unknown')
  expect(response.status).toBe(404)
  expect(await response.json()).toEqual({
    error: { code: 'NOT_FOUND', message: 'Route not found' },
  })
})
