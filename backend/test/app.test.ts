import { expect, test } from 'vitest'
import { createApp } from '../src/app.js'
import { openDatabase } from '../src/db/index.js'

const database = openDatabase(':memory:')
const app = createApp(database)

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

test('workspace API scopes channels and stores flat thread replies', async () => {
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

  const { key } = await create('/api/workspaces')
  const { key: otherKey } = await create('/api/workspaces')
  const workspace = `/api/w/${key}`
  const channels = `${workspace}/channels`
  const { id } = await create(channels, { name: ' notes ' })
  const { id: otherChannel } = await create(channels, { name: 'ideas' })
  expect((await post(channels, { name: 'notes' })).status).toBe(400)
  expect((await post(channels, { name: 'Notes!' })).status).toBe(400)
  expect((await post('/api/w/unknown/channels', { name: 'Notes!' })).status).toBe(404)
  const info = await app.request(workspace)
  expect(await info.json()).toMatchObject({
    agents: [],
    channels: [{ id, name: 'notes' }, { id: otherChannel, name: 'ideas' }],
  })

  const messages = `${channels}/${id}/messages`
  expect((await app.request(`/api/w/${otherKey}/channels/${id}/messages`)).status).toBe(404)
  const first = await create(messages, { body: 'A link https://example.com' })
  const second = await create(messages, { body: 'Second note' })
  const rootId = first.message.id
  const reply = await create(messages, { body: '@reader follow-up', parentId: rootId })
  expect(reply).toMatchObject({
    agentReply: null,
    message: { parentId: rootId, body: '@reader follow-up', replyCount: 0 },
  })
  expect((await post(messages, { body: 'Nested', parentId: reply.message.id })).status).toBe(400)
  expect((await post(`${channels}/${otherChannel}/messages`, {
    body: 'Wrong channel', parentId: rootId,
  })).status).toBe(400)
  expect((await app.request(`${messages}?parentId=${reply.message.id}`)).status).toBe(400)

  const list = await app.request(messages)
  expect(await list.json()).toEqual({
    messages: [{ ...first.message, replyCount: 1 }, second.message],
  })
  const thread = await app.request(`${messages}?parentId=${rootId}`)
  expect(await thread.json()).toEqual({ messages: [reply.message] })
})
