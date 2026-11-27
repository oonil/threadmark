import { expect, onTestFinished, test, vi } from 'vitest'
import { createApp } from '../../src/app.js'
import { openDatabase } from '../../src/db/client.js'
import type { AgentRunner } from '../../src/modules/agents/agents.runner.js'
import type { FileStorage } from '../../src/modules/files/files.storage.js'

const token = 'test-admin-token-'.repeat(4)
const confirmation = 'DELETE ALL WORKSPACES'

function setup(options: Parameters<typeof createApp>[1] = {}) {
  const database = openDatabase(':memory:')
  onTestFinished(() => { database.close() })
  const app = createApp(database, { adminResetToken: token, ...options })
  const post = (path: string, body?: object, headers: Record<string, string> = {}) => app.request(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body),
  })
  const reset = (body: object = { confirmation }, headers: Record<string, string> = { Authorization: `Bearer ${token}` }) => post('/api/admin/reset', body, headers)
  async function workspace() {
    const { key } = await (await post('/api/workspaces')).json()
    const base = `/api/w/${key}`
    const { channels } = await (await app.request(base)).json()
    const channel = `${base}/channels/${channels[0].id}`
    return { base, channel }
  }
  return { app, database, post, reset, workspace }
}

function storageStub(): FileStorage {
  return {
    direct: false, signUpload: vi.fn(async () => 'https://storage.example/upload'),
    signDownload: vi.fn(async () => 'https://storage.example/download'),
    put: vi.fn(async () => {}), size: vi.fn(async () => 1), remove: vi.fn(async () => {}),
  }
}

test('reset is disabled without a sufficiently long configured token', async () => {
  for (const adminResetToken of [undefined, 'short']) {
    const { reset } = setup({ adminResetToken })
    expect((await reset()).status).toBe(404)
  }
})

test('GET, bad credentials, wrong confirmation, and cross-origin requests cannot delete workspaces', async () => {
  const { app, database, reset, workspace } = setup()
  await workspace()
  expect((await app.request('/api/admin/reset')).status).toBe(404)
  expect((await reset({ confirmation }, {})).status).toBe(404)
  expect((await reset({ confirmation }, { Authorization: 'Bearer wrong' })).status).toBe(404)
  expect((await reset({ confirmation: 'delete all' })).status).toBe(400)
  expect((await reset({ confirmation }, { Authorization: `Bearer ${token}`, Origin: 'https://other.example' })).status).toBe(400)
  expect(database.prepare('SELECT COUNT(*) FROM workspaces').pluck().get()).toBe(1)
})

test('repeated incorrect credentials are rate limited', async () => {
  const { reset } = setup()
  for (let i = 0; i < 10; i++) expect((await reset({ confirmation }, {})).status).toBe(404)
  expect((await reset({ confirmation }, {})).status).toBe(429)
})

test('reset removes all workspace data and external files/results but keeps templates and channel protection', async () => {
  const storage = storageStub()
  const runner = Object.assign(vi.fn<AgentRunner>(async () => 'reply'), { cleanup: vi.fn(async () => {}) })
  const { app, database, post, reset, workspace } = setup({ storage, agentRunner: runner })
  const first = await workspace()
  const second = await workspace()
  const { message } = await (await post(`${first.channel}/messages`, { body: 'root' })).json()
  await post(`${first.channel}/messages`, { body: '@reader help', parentId: message.id })
  await post(`${first.base}/agents`, { name: 'custom', displayName: 'Custom', description: 'Demo', basePrompt: 'Demo' })
  await post(`${first.channel}/files`, { filename: 'note.txt', size: 1 })
  database.exec("UPDATE agent_runs SET started_at = 123, sprite_name = 'demo-sprite'")
  const response = await reset()
  expect(response.status).toBe(200)
  expect(response.headers.get('Cache-Control')).toBe('no-store')
  expect(await response.json()).toEqual({ ok: true })
  for (const table of ['workspaces', 'channels', 'messages', 'agents', 'agent_runs', 'files']) {
    expect(database.prepare(`SELECT COUNT(*) FROM ${table}`).pluck().get()).toBe(0)
  }
  expect(storage.remove).toHaveBeenCalledTimes(1)
  expect(runner.cleanup).toHaveBeenCalledWith(expect.objectContaining({ spriteName: 'demo-sprite', startedAt: 123, workspaceId: expect.any(String) }))
  expect(database.prepare('SELECT COUNT(*) FROM agents_library').pluck().get()).toBe(2)
  expect(database.pragma('foreign_key_check')).toEqual([])
  expect((await app.request(first.base)).status).toBe(404)
  expect((await app.request(second.base)).status).toBe(404)
  await workspace()
  expect(database.prepare('SELECT COUNT(*) FROM agents').pluck().get()).toBe(2)
  expect(() => database.exec("DELETE FROM channels WHERE name = 'unsorted'")).toThrow('The unsorted channel cannot be deleted')
  expect((await reset()).status).toBe(200)
  expect((await reset()).status).toBe(200)
})

test('queued and working jobs block reset', async () => {
  const { database, post, reset, workspace } = setup()
  const { channel } = await workspace()
  await post(`${channel}/messages`, { body: '@reader help' })
  for (const status of ['queued', 'working']) {
    database.prepare('UPDATE agent_runs SET status = ?').run(status)
    expect((await reset()).status).toBe(503)
  }
  expect(database.prepare('SELECT COUNT(*) FROM workspaces').pluck().get()).toBe(1)
})

test('missing storage credentials block deletion of existing file records', async () => {
  const { database, post, workspace } = setup({ storage: storageStub() })
  const { channel } = await workspace()
  await post(`${channel}/files`, { filename: 'note.txt', size: 1 })
  const unconfigured = createApp(database, { adminResetToken: token })
  const response = await unconfigured.request('/api/admin/reset', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ confirmation }),
  })
  expect(response.status).toBe(503)
  expect(database.prepare('SELECT COUNT(*) FROM files').pluck().get()).toBe(1)
})

test('Sprite cleanup failure retains run locations for retry', async () => {
  const runner = Object.assign(vi.fn<AgentRunner>(async () => 'reply'), {
    cleanup: vi.fn(async () => {}).mockRejectedValueOnce(new Error('Sprite unavailable')),
  })
  const { database, post, reset, workspace } = setup({ agentRunner: runner })
  const { channel } = await workspace()
  await post(`${channel}/messages`, { body: '@reader help' })
  database.exec("UPDATE agent_runs SET started_at = 123, sprite_name = 'demo-sprite'")
  expect((await reset()).status).toBe(503)
  expect(database.prepare('SELECT COUNT(*) FROM agent_runs').pluck().get()).toBe(1)
  expect((await reset()).status).toBe(200)
})

test('external cleanup failure retains database rows for retry', async () => {
  const storage = storageStub()
  vi.mocked(storage.remove).mockRejectedValueOnce(new Error('storage denied'))
  const { database, post, reset, workspace } = setup({ storage })
  const { channel } = await workspace()
  await post(`${channel}/files`, { filename: 'note.txt', size: 1 })
  expect((await reset()).status).toBe(503)
  expect(database.prepare('SELECT COUNT(*) FROM workspaces').pluck().get()).toBe(1)
  expect(database.prepare('SELECT COUNT(*) FROM files').pluck().get()).toBe(1)
  expect((await reset()).status).toBe(200)
})

test('database deletion failure rolls back records and default-channel trigger', async () => {
  const { database, reset, workspace } = setup()
  await workspace()
  database.exec("CREATE TRIGGER fail_reset BEFORE DELETE ON workspaces BEGIN SELECT RAISE(ABORT, 'test failure'); END")
  expect((await reset()).status).toBe(503)
  expect(database.prepare('SELECT COUNT(*) FROM workspaces').pluck().get()).toBe(1)
  expect(database.prepare('SELECT COUNT(*) FROM channels').pluck().get()).toBe(1)
  expect(() => database.exec("DELETE FROM channels WHERE name = 'unsorted'")).toThrow('The unsorted channel cannot be deleted')
})

test('reset blocks concurrent API writes and another reset while health stays available', async () => {
  const storage = storageStub()
  let release!: () => void
  vi.mocked(storage.remove).mockImplementation(() => new Promise<void>(resolve => { release = resolve }))
  const { app, post, reset, workspace } = setup({ storage })
  const { channel } = await workspace()
  await post(`${channel}/files`, { filename: 'note.txt', size: 1 })
  const pending = reset()
  await vi.waitFor(() => expect(storage.remove).toHaveBeenCalled())
  expect((await post('/api/workspaces')).status).toBe(503)
  expect((await reset()).status).toBe(503)
  expect((await app.request('/api/health')).status).toBe(200)
  release()
  expect((await pending).status).toBe(200)
  expect((await post('/api/workspaces')).status).toBe(201)
})

test('live direct upload URLs block reset until they expire', async () => {
  const storage = storageStub()
  storage.direct = true
  const { database, post, reset, workspace } = setup({ storage })
  const { channel } = await workspace()
  await post(`${channel}/files`, { filename: 'note.txt', size: 1 })
  expect((await reset()).status).toBe(503)
  database.prepare('UPDATE files SET created_at = ?').run(Date.now() - 360_001)
  expect((await reset()).status).toBe(200)
})
