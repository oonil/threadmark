import { expect, onTestFinished } from 'vitest'
import { createApp } from '../../src/app.js'
import { openDatabase } from '../../src/db/client.js'

export function createTestApp() {
  const database = openDatabase(':memory:')
  onTestFinished(() => { database.close() })
  const app = createApp(database)

  const post = (path: string, body?: object) => app.request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  async function create(path: string, body?: object) {
    const response = await post(path, body)
    expect(response.status).toBe(201)
    return response.json()
  }

  return { app, post, create }
}
