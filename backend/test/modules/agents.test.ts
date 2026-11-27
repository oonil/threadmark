import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { SpritesClient, type Sprite } from '@fly/sprites'
import { setTimeout } from 'node:timers/promises'
import { expect, onTestFinished, test, vi } from 'vitest'
import { z } from 'zod'
import { createApp } from '../../src/app.js'
import { openDatabase } from '../../src/db/client.js'
import { migrateDatabase } from '../../src/db/migrate.js'
import type { AgentRunner } from '../../src/modules/agents/agents.runner.js'
import { createFlyAgentRunner, recheckSpriteResult } from '../../src/sprites/sprite-runner.js'

const resultSchema = z.object({ reply: z.string().min(1).max(4_000) })

interface SpriteTransport {
  execute(name: string, payload: string, signal?: AbortSignal, report?: Parameters<AgentRunner>[2]): Promise<string>
}

function createSpriteRunner(transport: SpriteTransport): AgentRunner {
  return async ({ spriteName, agent, basePrompt, mode, context }, signal, report) => {
    const result = await transport.execute(spriteName, JSON.stringify({ agent, basePrompt, mode, context }), signal, report)
    return resultSchema.parse(JSON.parse(result)).reply
  }
}

function setup() {
  const database = openDatabase(':memory:')
  const controllers: AbortController[] = []
  onTestFinished(() => {
    controllers.forEach((controller) => controller.abort())
    database.close()
  })

  function boot(agentRunner?: AgentRunner, trustFlyProxy?: boolean, piModel = 'test-model', spriteName = 'demo-sprite') {
    const controller = new AbortController()
    controllers.push(controller)
    const app = createApp(database, { agentRunner, piModel, spriteName, signal: controller.signal, trustFlyProxy })
    return {
      stop: () => controller.abort(),
      request: (path: string, init: RequestInit) => app.request(path, init),
      get: async (path: string) => (await app.request(path)).json(),
      install: (base: string, name: string) => app.request(`${base}/agents-library/${name}/install`, { method: 'POST' }),
      createAgent: (base: string, body: object) => app.request(`${base}/agents`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      }),
      post: async (path: string, body?: object, address?: string) => {
        const headers = new Headers({ 'Content-Type': 'application/json' })
        if (address) headers.set('Fly-Client-IP', address)
        const response = await app.request(path, { method: 'POST', headers, body: JSON.stringify(body) })
        expect(response.status).toBe(201)
        return response.json()
      },
    }
  }
  return { boot, database }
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

test('runs Uncle with his Thanksgiving persona without exposing thread content', async () => {
  const { boot } = setup()
  const runner = vi.fn<AgentRunner>().mockResolvedValue('Christ, kid. Pass the damn turkey.')
  const app = boot(runner)
  const { messages, rootId } = await createThread(app)
  await app.post(messages, { body: '@uncle how is the weather', parentId: rootId })

  await vi.waitFor(() => expect(runner).toHaveBeenCalledTimes(1))
  const input = runner.mock.calls[0][0]
  expect(input.basePrompt).toContain('Swear casually and often')
  expect(input.context).toEqual({
    root: '', recent: [],
    request: 'Someone at Thanksgiving dinner is asking for help. Respond in character according to your base prompt, including its profanity and attitude.',
  })
})

test('runs thread mentions FIFO on the same workspace Sprite and scopes notifications', async () => {
  const { boot, database } = setup()
  const releases: Array<() => void> = []
  const execute = vi.fn(async (_name: string, _payload: string) => {
    await new Promise<void>((resolve) => releases.push(resolve))
    return '{"reply":"Mock result"}'
  })
  const app = boot(createSpriteRunner({ execute }))
  const { base, messages, channelId, rootId } = await createThread(app)
  expect((await app.get(base)).agents).toContainEqual(expect.objectContaining({ name: 'reader' }))
  expect((await app.post(messages, { body: 'https://example.com/@reader' })).agentReply).toBeNull()
  expect((await app.post(messages, { body: 'name@reader and @reader-extra', parentId: rootId })).agentReply).toBeNull()

  const first = await app.post(messages, { body: '@READER summarize', parentId: rootId })
  const second = await app.post(messages, { body: '@reader again', parentId: rootId })
  database.prepare("UPDATE agents SET base_prompt = ? WHERE slug = 'reader'").run('Updated prompt for future jobs')
  expect(first.agentReply).toMatchObject({ status: 'pending', runStatus: 'queued', runMode: 'pi' })
  const notifications = () => app.get(`${base}/notifications`)
  await vi.waitFor(async () => {
    expect((await notifications()).runs.map(({ status }: { status: string }) => status)).toEqual(['queued', 'working'])
    expect(execute).toHaveBeenCalledTimes(1)
  })
  const current = await app.get(`${messages}?parentId=${rootId}`)
  expect(current.messages).toContainEqual(expect.objectContaining({ id: first.agentReply.id, runStatus: 'working' }))
  expect((await notifications()).runs[0]).toMatchObject({ agent: 'reader', mode: 'pi', channelId, channelName: 'unsorted', threadId: rootId })
  const other = await createThread(app)
  expect((await app.get(`${other.base}/notifications`)).runs).toEqual([])

  releases[0]()
  await vi.waitFor(() => expect(execute).toHaveBeenCalledTimes(2))
  expect(execute.mock.calls[0][0]).toBe('demo-sprite')
  expect(execute.mock.calls[1][0]).toBe(execute.mock.calls[0][0])
  const payload = JSON.parse(execute.mock.calls[1][1])
  expect(payload).toMatchObject({
    agent: 'reader', mode: 'pi', basePrompt: expect.stringContaining('Summarize the saved link or note'),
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
  const { boot, database } = setup()
  let release!: (result: string) => void
  const interrupted = boot(() => new Promise((resolve) => { release = resolve }))
  const { base, messages, rootId } = await createThread(interrupted)
  const first = await interrupted.post(messages, { body: '@reader interrupted', parentId: rootId })
  await vi.waitFor(() => expect(release).toBeDefined())
  await interrupted.post(messages, { body: '@reader queued', parentId: rootId })
  database.exec("UPDATE agent_runs SET agent = 'reader', base_prompt = NULL WHERE status = 'queued'")
  interrupted.stop()
  release('Old result that must be ignored')
  const runner = vi.fn<AgentRunner>(async (_input, _signal, report) => {
    report?.({ stage: 'model_responded', statusCode: 429 })
    throw new Error('Secret from upstream must not be exposed')
  })
  const restarted = boot(runner)
  await vi.waitFor(async () => {
    const status = await restarted.get(`${base}/notifications`)
    expect(status.runs.map(({ status }: { status: string }) => status)).toEqual(['failed', 'failed'])
    expect(status.runs[0]).toMatchObject({
      error: expect.stringContaining('The Sprite run failed'),
      steps: [{ stage: 'queued' }, { stage: 'working' }, { stage: 'model_responded', statusCode: 429 }, { stage: 'failed' }],
    })
    expect(JSON.stringify(status)).not.toContain('Secret from upstream')
  })
  expect(runner).toHaveBeenCalledTimes(1)
  expect(runner.mock.calls).toEqual([[expect.objectContaining({
    agent: 'reader', mode: 'pi', basePrompt: expect.any(String),
    context: expect.objectContaining({ request: '@reader queued' }),
  }), expect.any(AbortSignal), expect.any(Function)]])
  const { messages: thread } = await restarted.get(`${messages}?parentId=${rootId}`)
  expect(thread).toContainEqual(expect.objectContaining({
    id: first.agentReply.id, status: 'error', runStatus: 'failed', body: expect.stringContaining('restarted'),
  }))
  expect(JSON.stringify(thread)).not.toContain('Secret from upstream')
})

test.each(['connection loss', 'backend restart'])('recovers a saved reply after %s without re-executing Pi', async (scenario) => {
  const { boot, database } = setup()
  const results = new Map<string, string>()
  const execFile = vi.fn(async (_file: string, args: string[]) => {
    const [, , , runId, operation] = args
    if (operation === 'remove') {
      expect(database.prepare('SELECT status FROM agent_runs WHERE id = ?').pluck().get(runId)).toBe('completed')
      results.delete(runId)
    }
    return { stdout: results.get(runId) ?? '', stderr: '', exitCode: 0 }
  })
  const spawn = vi.fn((_file: string, args: string[]) => {
    const command = Object.assign(new EventEmitter(), {
      stdin: new PassThrough(), stdout: new PassThrough(), stderr: new PassThrough(), close: vi.fn(),
    })
    command.stdin.once('finish', () => {
      const runId = args[3]
      results.set(runId, JSON.stringify({
        version: 1, runId, code: 0, stopReason: 'stop', reply: 'Saved answer',
        status: 200, failure: 'connector_stream_interrupted',
      }))
      if (scenario === 'connection loss') command.emit('error', new Error('Lost the exec stream'))
    })
    queueMicrotask(() => command.emit('spawn'))
    return command
  })
  const sprite = { spawn, execFile, urlSettings: { auth: 'sprite' } } as unknown as Sprite
  const lookup = vi.spyOn(SpritesClient.prototype, 'getSprite').mockResolvedValue(sprite)
  onTestFinished(() => lookup.mockRestore())

  const runner = () => createFlyAgentRunner('test-token', 'https://api.sprites.dev/v1/gateway/openai/test')
  let app = boot(runner(), false, 'test-model')
  const { base, messages, rootId } = await createThread(app)
  const { agentReply } = await app.post(messages, { body: '@reader test', parentId: rootId })
  if (scenario === 'backend restart') {
    await vi.waitFor(() => expect(results.size).toBe(1))
    app.stop()
    app = boot(runner(), false, 'test-model')
  }
  await vi.waitFor(async () => {
    const { messages: thread } = await app.get(`${messages}?parentId=${rootId}`)
    expect(thread.filter((message: { body: string }) => message.body === 'Saved answer'))
      .toEqual([expect.objectContaining({ id: agentReply.id, runStatus: 'completed',
        meta: { sprite: 'demo-sprite', model: 'test-model', durationMs: expect.any(Number) },
      })])
    const { runs } = await app.get(`${base}/notifications`)
    expect(runs[0].steps).toContainEqual(expect.objectContaining({ stage: 'checking_sprite_result' }))
    expect(results.size).toBe(0)
  })
  expect(spawn).toHaveBeenCalledTimes(1)
})

test('makes one final recovery check after the original deadline', async () => {
  const read = vi.fn(async () => '')
  const location = { runId: 'example-run1', spriteName: 'private-sprite', startedAt: Date.now() - 90_001 }
  await expect(recheckSpriteResult(read, location)).rejects.toThrow('no final result could be recovered')
  expect(read).toHaveBeenCalledTimes(1)
})

test('applies workspace and client limits while saving user messages', async () => {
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
  expect(capped.agentReply).toMatchObject({ runStatus: 'queued' })
})


test('installs both default agents in every workspace and repairs missing defaults at startup', async () => {
  const { boot, database } = setup()
  const app = boot()
  const first = await createThread(app)
  const second = await createThread(app)
  const names = ['uncle', 'reader']
  expect((await app.get(first.base)).agents.map(({ name }: { name: string }) => name)).toEqual(names)
  expect((await app.get(second.base)).agents.map(({ name }: { name: string }) => name)).toEqual(names)
  expect((await app.get(`${first.base}/agents-library`)).agents)
    .toEqual(names.map(name => expect.objectContaining({ name, installed: true })))
  expect((await app.install(first.base, 'reader')).status).toBe(200)
  expect((await app.install(first.base, 'mock')).status).toBe(404)
  database.exec(`
    INSERT INTO agents_library (slug, display_name, description, base_prompt, mode)
    VALUES ('ask', 'Ask', 'Legacy agent', 'Legacy prompt', 'pi');
    INSERT INTO agents (workspace_id, slug, library_slug, display_name, description, base_prompt, mode)
    SELECT id, 'ask', 'ask', 'Ask', 'Legacy agent', 'Legacy prompt', 'pi' FROM workspaces;
  `)
  database.prepare("DELETE FROM agents WHERE slug = 'reader'").run()
  migrateDatabase(database)
  migrateDatabase(database)
  expect(database.prepare('SELECT COUNT(*) FROM agents').pluck().get()).toBe(4)
  expect((await app.get(`${first.base}/agents-library`)).agents)
    .toEqual(names.map(name => expect.objectContaining({ name, installed: true })))
  expect((await app.install(first.base, 'ask')).status).toBe(404)
  expect((await app.post(first.messages, { body: '@ask summarize' })).agentReply).toBeNull()
  const { agents } = await app.get(first.base)
  expect(agents[1]).toMatchObject({ name: 'reader', mode: 'pi', settings: { answerMode: 'strict', maxReplyWords: 50 } })
  expect(agents[0]).toMatchObject({ name: 'uncle', settings: { answerMode: 'strict' } })
})

test('creates workspace Pi agents and snapshots their model, prompt, and thread at submission', async () => {
  const { boot, database } = setup()
  const runner = vi.fn<AgentRunner>().mockResolvedValue('Grounded Pi response')
  const app = boot(runner, false, 'openrouter/free')
  const first = await createThread(app)
  const other = await createThread(app)
  const input = { name: 'note-helper', displayName: 'Note Helper', description: 'Summarize notes', basePrompt: 'The private base prompt' }
  const created = await app.createAgent(first.base, input)
  expect(created.status).toBe(201)
  expect(await created.json()).toEqual({ name: input.name, displayName: input.displayName, description: input.description, mode: 'pi', available: true,
    settings: { answerMode: 'open', maxOutputTokens: 512, maxReplyWords: null, temperature: null } })
  expect((await app.createAgent(first.base, input)).status).toBe(400)
  expect((await app.createAgent(first.base, { ...input, name: 'reader' })).status).toBe(400)
  const prompt = await app.request(`${first.base}/agents/${input.name}/prompt`, {})
  expect(prompt.status).toBe(200)
  expect(prompt.headers.get('Cache-Control')).toBe('no-store')
  expect(await prompt.json()).toEqual({ basePrompt: input.basePrompt })
  expect((await app.request(`${other.base}/agents/${input.name}/prompt`, {})).status).toBe(404)
  expect((await app.get(first.base)).agents.find((agent: { name: string }) => agent.name === input.name)).not.toHaveProperty('basePrompt')
  expect((await app.get(other.base)).agents).toHaveLength(2)
  expect((await app.post(other.messages, { parentId: other.rootId, body: '@note-helper explain' })).agentReply).toBeNull()

  const run = await app.post(first.messages, { parentId: first.rootId, body: '@note-helper explain' })
  expect(run.agentReply).toMatchObject({ runMode: 'pi', runStatus: 'queued' })
  expect(database.prepare('SELECT model, base_prompt AS prompt, context_json AS context FROM agent_runs').get()).toEqual({
    model: 'openrouter/free', prompt: input.basePrompt,
    context: JSON.stringify({ root: 'Saved thread root', recent: [], request: '@note-helper explain' }),
  })
  await vi.waitFor(async () => {
    expect((await app.get(`${first.base}/notifications`)).runs).toEqual([expect.objectContaining({ mode: 'pi', status: 'completed' })])
    expect((await app.get(`${first.messages}?parentId=${first.rootId}`)).messages)
      .toContainEqual(expect.objectContaining({ id: run.agentReply.id, runMode: 'pi', body: 'Grounded Pi response' }))
  })
  expect(runner.mock.calls[0]?.[0]).toMatchObject({ model: 'openrouter/free', basePrompt: input.basePrompt })
})


test('queues distinct channel mentions in order and saves both replies in their thread', async () => {
  const { boot, database } = setup()
  const replies: Array<(body: string) => void> = []
  const runner = vi.fn<AgentRunner>(() => new Promise(resolve => replies.push(resolve)))
  const app = boot(runner, false, 'gpt-6-luna')
  const { base, messages } = await createThread(app)
  const settings = { answerMode: 'strict', maxOutputTokens: 384, maxReplyWords: 10, temperature: 0.2 }
  const input = { name: 'notes', displayName: 'Notes', description: 'Read notes', basePrompt: 'Summarize notes', settings }
  expect((await app.createAgent(base, { ...input, settings: { maxOutputTokens: 63 } })).status).toBe(400)
  const agent = await app.createAgent(base, input)
  expect(agent.status).toBe(201)
  expect(await agent.json()).toMatchObject({ settings })

  const body = 'https://example.com/@reader @NOTES @notes and @reader summarize this'
  const { message, agentReply, agentReplies } = await app.post(messages, { body })
  expect(message).toMatchObject({ parentId: null, replyCount: 2, body })
  expect(agentReplies).toEqual([
    expect.objectContaining({ author: 'agent:notes', parentId: message.id, runStatus: 'queued' }),
    expect.objectContaining({ author: 'agent:reader', parentId: message.id, runStatus: 'queued' }),
  ])
  expect(agentReply).toEqual(agentReplies[0])
  database.prepare("UPDATE agents SET settings_json = NULL WHERE slug = 'notes'").run()

  await vi.waitFor(() => expect(replies).toHaveLength(1))
  expect(runner.mock.calls[0][0]).toMatchObject({ agent: 'notes', settings, context: { root: body, recent: [], request: body } })
  expect((await app.get(`${messages}?parentId=${message.id}`)).messages.map(({ runStatus }: { runStatus: string }) => runStatus))
    .toEqual(['working', 'queued'])
  replies[0]('one two three four five six seven eight nine ten eleven twelve')
  await vi.waitFor(() => expect(replies).toHaveLength(2))
  expect(runner.mock.calls[1][0]).toMatchObject({ agent: 'reader', context: { root: body, recent: [], request: body } })
  replies[1]('Mock finished')
  await vi.waitFor(async () => {
    expect((await app.get(`${messages}?parentId=${message.id}`)).messages).toEqual([
      expect.objectContaining({ id: agentReplies[0].id, body: 'one two three four five six seven eight nine ten…' }),
      expect.objectContaining({ id: agentReplies[1].id, body: 'Mock finished' }),
    ])
    expect((await app.get(`${base}/notifications`)).runs).toEqual([
      expect.objectContaining({ agent: 'reader', threadId: message.id, status: 'completed' }),
      expect.objectContaining({ agent: 'notes', threadId: message.id, status: 'completed' }),
    ])
  })
  expect((await app.get(messages)).messages).toHaveLength(2)
  expect(runner).toHaveBeenCalledTimes(2)
})
