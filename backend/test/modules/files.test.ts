import { expect, onTestFinished, test, vi } from 'vitest'
import { createApp } from '../../src/app.js'
import { openDatabase } from '../../src/db/client.js'
import type { AgentRunner } from '../../src/modules/agents/agents.runner.js'
import type { FileStorage } from '../../src/modules/files/files.storage.js'

test('uploads a file, scopes it to its message, and saves a thread agent artifact', async () => {
  const database = openDatabase(':memory:')
  const stop = new AbortController()
  onTestFinished(() => { stop.abort(); database.close() })
  const objects = new Map<string, Uint8Array>()
  const storage: FileStorage = {
    direct: false,
    signUpload: async () => { throw new Error('Using backend upload') },
    put: async (key, bytes) => { if (!objects.has(key)) objects.set(key, bytes) },
    size: async key => objects.get(key)?.length,
    signDownload: async (key, filename) => `https://storage.example/${key}?${filename ?? ''}`,
    remove: async key => { objects.delete(key) },
  }
  const runner = vi.fn<AgentRunner>(async ({ context }) => {
    expect(context.attachments).toEqual([expect.objectContaining({ filename: 'notes.md', size: 5 })])
    return { reply: 'Saved the action items.', artifact: { filename: 'actions.md', text: 'Send the brief.' } }
  })
  const app = createApp(database, { storage, agentRunner: runner, signal: stop.signal, piModel: 'test-model' })
  async function post(path: string, body?: object) {
    return app.request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  }
  async function workspace() {
    const { key } = await (await post('/api/workspaces')).json()
    const path = `/api/w/${key}`
    const { channels, filesEnabled } = await (await app.request(path)).json()
    expect(filesEnabled).toBe(true)
    return { path, channel: `${path}/channels/${channels[0].id}` }
  }
  const { path, channel } = await workspace()
  const other = await workspace()
  const files = `${channel}/files`
  const ticketResponse = await post(files, { filename: 'notes.md', size: 5 })
  expect(ticketResponse.status).toBe(201)
  const ticket = await ticketResponse.json()
  const upload = (body: string) => app.request(ticket.uploadUrl, { method: 'PUT', body })
  expect((await upload('too large')).status).toBe(400)
  expect((await post(`${files}/${ticket.id}/complete`)).status).toBe(400)
  expect((await upload('hello')).status).toBe(204)
  const completed = await post(`${files}/${ticket.id}/complete`)
  expect(completed.status).toBe(200)
  expect((await post(`${other.channel}/messages`, { body: '', fileIds: [ticket.id] })).status).toBe(404)
  expect((await app.request(`${files}/${ticket.id}/download`)).status).toBe(404)

  const root = await post(`${channel}/messages`, { body: '', fileIds: [ticket.id] })
  expect(root.status).toBe(201)
  const { message } = await root.json()
  expect(message.attachments).toEqual([{ id: ticket.id, filename: 'notes.md', size: 5 }])
  expect((await post(`${channel}/messages`, { body: '', fileIds: [ticket.id] })).status).toBe(404)
  expect((await app.request(`${files}/${ticket.id}/download`)).status).toBe(302)
  expect((await app.request(`${other.channel}/files/${ticket.id}/download`)).status).toBe(404)
  expect((await post(`${path}/agents-library/mock/install`)).status).toBe(201)
  expect((await post(`${channel}/messages`, { body: '@mock create a file', parentId: message.id })).status).toBe(201)
  await vi.waitFor(async () => {
    const { messages } = await (await app.request(`${channel}/messages?parentId=${message.id}`)).json()
    const artifact = messages.at(-1)?.attachments?.[0]
    expect(artifact).toMatchObject({ filename: 'actions.md' })
    expect((await app.request(`${files}/${artifact.id}/download`)).status).toBe(302)
  })
  expect(runner).toHaveBeenCalledTimes(1)
  expect((await app.request(`${channel}/messages/${message.id}`, { method: 'DELETE' })).status).toBe(204)
  expect((await app.request(`${files}/${ticket.id}/download`)).status).toBe(404)

  const otherFiles = `${other.channel}/files`
  const reserve = () => post(otherFiles, { filename: 'capacity.bin', size: 5 * 1024 * 1024 })
  const reservations: string[] = []
  for (let i = 0; i < 5; i++) {
    const response = await reserve()
    expect(response.status).toBe(201)
    reservations.push((await response.json()).id)
  }
  expect((await reserve()).status).toBe(429)
  expect((await app.request(`${otherFiles}/${reservations[0]}`, { method: 'DELETE' })).status).toBe(204)
  expect((await reserve()).status).toBe(429)
  database.prepare('UPDATE files SET expires_at = 0 WHERE id = ?').run(reservations[0])
  const cleanup = new AbortController()
  onTestFinished(() => cleanup.abort())
  createApp(database, { storage, signal: cleanup.signal })
  await vi.waitFor(() =>
    expect(database.prepare('SELECT id FROM files WHERE id = ?').get(reservations[0])).toBeUndefined())
  expect((await reserve()).status).toBe(201)
})
