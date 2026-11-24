import { setTimeout } from 'node:timers/promises'
import { expect, onTestFinished, test, vi } from 'vitest'
import { createApp } from '../../src/app.js'
import { openDatabase } from '../../src/db/client.js'
import type { AgentRunner } from '../../src/modules/agents/agents.runner.js'
import { createSpriteRunner } from '../../src/sprites/sprite-runner.js'

function setup() {
  const database = openDatabase(':memory:')
  const controllers: AbortController[] = []
  onTestFinished(() => {
    controllers.forEach((controller) => controller.abort())
    database.close()
  })

  function boot(agentRunner?: AgentRunner, trustFlyProxy?: boolean) {
    const controller = new AbortController()
    controllers.push(controller)
    const app = createApp(database, { agentRunner, signal: controller.signal, trustFlyProxy })
    return {
      stop: () => controller.abort(),
      get: async (path: string) => (await app.request(path)).json(),
      post: async (path: string, body?: object, address?: string) => {
        const headers = new Headers({ 'Content-Type': 'application/json' })
        if (address) headers.set('Fly-Client-IP', address)
        const response = await app.request(path, { method: 'POST', headers, body: JSON.stringify(body) })
        expect(response.status).toBe(201)
        return response.json()
      },
    }
  }
  return { boot }
}

type App = ReturnType<ReturnType<typeof setup>['boot']>

async function createThread(app: App) {
  const { key } = await app.post('/api/workspaces')
  const base = `/api/w/${key}`
  const { channels } = await app.get(base)
  const messages = `${base}/channels/${channels[0].id}/messages`
  const { message } = await app.post(messages, { body: 'Saved thread root' })
  return { base, messages, channelId: channels[0].id, rootId: message.id as string }
}

test('runs thread mentions FIFO on the same workspace Sprite and scopes notifications', async () => {
  const { boot } = setup()
  const releases: Array<() => void> = []
  const execute = vi.fn(async (_name: string, _payload: string) => {
    await new Promise<void>((resolve) => releases.push(resolve))
    return '{"reply":"Mock result"}'
  })
  const app = boot(createSpriteRunner({ execute }))
  const { base, messages, channelId, rootId } = await createThread(app)
  expect((await app.get(base)).agents).toEqual([expect.objectContaining({ name: 'reader' })])
  expect((await app.post(messages, { body: '@reader top-level' })).agentReply).toBeNull()
  expect((await app.post(messages, { body: 'name@reader and @reader-extra', parentId: rootId })).agentReply).toBeNull()

  const first = await app.post(messages, { body: '@READER summarize', parentId: rootId })
  const second = await app.post(messages, { body: '@reader again', parentId: rootId })
  expect(first.agentReply).toMatchObject({ status: 'pending', runStatus: 'queued', runMode: 'mock' })
  const notifications = () => app.get(`${base}/notifications`)
  await vi.waitFor(async () => {
    expect((await notifications()).runs.map(({ status }: { status: string }) => status)).toEqual(['queued', 'working'])
    expect(execute).toHaveBeenCalledTimes(1)
  })
  const current = await app.get(`${messages}?parentId=${rootId}`)
  expect(current.messages).toContainEqual(expect.objectContaining({ id: first.agentReply.id, runStatus: 'working' }))
  expect((await notifications()).runs[0]).toMatchObject({ agent: 'reader', mode: 'mock', channelId, channelName: 'unsorted', threadId: rootId })
  const other = await createThread(app)
  expect((await app.get(`${other.base}/notifications`)).runs).toEqual([])

  releases[0]()
  await vi.waitFor(() => expect(execute).toHaveBeenCalledTimes(2))
  expect(execute.mock.calls[0][0]).toMatch(/^threadmark-[a-f0-9]{24}$/)
  expect(execute.mock.calls[1][0]).toBe(execute.mock.calls[0][0])
  const payload = JSON.parse(execute.mock.calls[1][1])
  expect(payload).toMatchObject({
    agent: 'reader',
    context: { root: 'Saved thread root', recent: ['name@reader and @reader-extra', '@READER summarize'], request: '@reader again' },
  })
  releases[1]()
  await vi.waitFor(async () => {
    const feed = await notifications()
    expect(feed.runs.map(({ status }: { status: string }) => status)).toEqual(['completed', 'completed'])
    const { messages: thread } = await app.get(`${messages}?parentId=${rootId}`)
    expect(thread).toContainEqual(expect.objectContaining({
      id: second.agentReply.id, status: 'done', runStatus: 'completed', body: 'Mock result',
    }))
  })
})

test('recovers queued work after restart and does not rerun an interrupted job', async () => {
  const { boot } = setup()
  let release!: (result: string) => void
  const interrupted = boot(() => new Promise((resolve) => { release = resolve }))
  const { base, messages, rootId } = await createThread(interrupted)
  const first = await interrupted.post(messages, { body: '@reader interrupted', parentId: rootId })
  await vi.waitFor(() => expect(release).toBeDefined())
  await interrupted.post(messages, { body: '@reader queued', parentId: rootId })
  interrupted.stop()
  release('Old result that must be ignored')
  const runner = vi.fn(async () => { throw new Error('Secret from upstream must not be exposed') })
  const restarted = boot(runner)
  await vi.waitFor(async () => {
    const status = await restarted.get(`${base}/notifications`)
    expect(status.runs.map(({ status }: { status: string }) => status)).toEqual(['failed', 'failed'])
  })
  expect(runner).toHaveBeenCalledTimes(1)
  expect(runner.mock.calls).toEqual([[expect.objectContaining({
    context: expect.objectContaining({ request: '@reader queued' }),
  }), expect.any(AbortSignal)]])
  const { messages: thread } = await restarted.get(`${messages}?parentId=${rootId}`)
  expect(thread).toContainEqual(expect.objectContaining({
    id: first.agentReply.id, status: 'error', runStatus: 'failed', body: expect.stringContaining('restarted'),
  }))
  expect(JSON.stringify(thread)).not.toContain('Secret from upstream')
})

test('applies workspace, client, and Sprite limits while saving user messages', async () => {
  const { boot } = setup()
  const app = boot(async () => {
    await setTimeout(1)
    return 'Mock replied'
  }, true)
  const first = await createThread(app)
  const second = await createThread(app)
  const post = (thread: typeof first, address = '203.0.113.8') => app.post(
    thread.messages, { body: '@reader summarize', parentId: thread.rootId }, address,
  )
  for (const thread of [first, second]) {
    for (let index = 0; index < 10; index++) expect((await post(thread)).agentReply.runStatus).toBe('queued')
  }
  expect(await post(first, '203.0.113.9')).toMatchObject({
    message: { author: 'you', body: '@reader summarize' },
    agentReply: { status: 'error', runStatus: 'failed', body: expect.stringContaining('Too many') },
  })
  const third = await createThread(app)
  expect((await post(third)).agentReply.runStatus).toBe('failed')
  expect((await post(third, '203.0.113.9')).agentReply.runStatus).toBe('queued')
  for (let index = 0; index < 7; index++) {
    expect((await post(await createThread(app), '203.0.113.9')).agentReply.runStatus).toBe('queued')
  }
  const capped = await post(await createThread(app), '203.0.113.9')
  expect(capped.agentReply).toMatchObject({ runStatus: 'failed', body: expect.stringContaining('Sprite limit') })
})
