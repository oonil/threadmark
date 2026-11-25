import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { APIError, SpritesClient, type Sprite } from '@fly/sprites'
import { z } from 'zod'
import { AgentExecutionError, type AgentRunner } from '../modules/agents/agents.runner.js'

function loadWorker(name: 'reader' | 'pi') {
  const source = readFileSync(new URL(`./${name}-worker.mjs`, import.meta.url), 'utf8')
  return { name, source, version: createHash('sha256').update(source).digest('hex').slice(0, 16) }
}

const mockWorker = loadWorker('reader')
const piWorker = loadWorker('pi')
const resultSchema = z.object({ reply: z.string().min(1).max(4_000) })
const piResultSchema = z.object({
  reply: z.string(), status: z.number().nullable(), failure: z.string().nullable(),
  code: z.number().nullable(), stopReason: z.string().nullable(),
})
const bootstrap = `
import { mkdir, rename, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { pathToFileURL } from 'node:url'

const [name, version, inlineSource] = process.argv.slice(1)
let source = inlineSource
let payload
if (name === 'pi') {
  let input = ''
  for await (const chunk of process.stdin.setEncoding('utf8')) {
    input += chunk
    if (input.length > 100_000) throw new Error('Pi input exceeded its limit')
  }
  const envelope = JSON.parse(input)
  source = envelope.source
  payload = envelope.payload
}
const dir = homedir() + '/.threadmark'
const file = dir + '/' + name + '-' + version + '.mjs'
await mkdir(dir, { recursive: true, mode: 0o700 })
try {
  await stat(file)
} catch (error) {
  if (error.code !== 'ENOENT') throw error
  const temporary = file + '.' + process.pid + '.tmp'
  await writeFile(temporary, source, { mode: 0o600 })
  await rename(temporary, file)
}
const worker = await import(pathToFileURL(file).href)
if (name === 'pi') console.log(JSON.stringify(await worker.runPiTask(payload)))
`

export interface SpriteTransport {
  execute(name: string, payload: string, signal?: AbortSignal): Promise<string>
}

async function privateSprite(client: SpritesClient, name: string) {
  try {
    const sprite = await client.getSprite(name)
    if (sprite.urlSettings?.auth !== 'sprite') throw new Error('Expected a private Sprite')
    return sprite
  } catch (error) {
    if (!(error instanceof APIError) || error.statusCode !== 404) throw error
    return client.createSprite(name, { urlSettings: { auth: 'sprite', privateAccess: 'admins' } })
  }
}

function runWorker(sprite: Sprite, payload: string, worker: ReturnType<typeof loadWorker>, signal?: AbortSignal) {
  const deadline = AbortSignal.timeout(worker.name === 'pi' ? 90_000 : 45_000)
  const stop = signal ? AbortSignal.any([signal, deadline]) : deadline
  stop.throwIfAborted()
  return new Promise<string>((resolve, reject) => {
    const args = ['--input-type=module', '-e', bootstrap, worker.name, worker.version]
    if (worker.name === 'reader') args.push(worker.source)
    const command = sprite.spawn('node', args)
    let output = ''
    const fail = () => {
      stop.removeEventListener('abort', fail)
      command.close()
      reject(new AgentExecutionError('The Sprite worker did not complete.'))
    }
    stop.addEventListener('abort', fail, { once: true })
    command.on('error', fail)
    command.once('spawn', () => {
      if (stop.aborted) fail()
      else command.stdin.end(worker.name === 'pi' ? JSON.stringify({ source: worker.source, payload: JSON.parse(payload) }) : payload)
    })
    command.stdout.setEncoding('utf8').on('data', (chunk: string) => {
      output += chunk
      if (output.length > 32_000) fail()
    })
    command.stderr.resume()
    command.once('exit', (code: number) => {
      stop.removeEventListener('abort', fail)
      if (code === 0) resolve(output)
      else fail()
    })
  })
}

export function createFlySpriteTransport(token: string, worker = mockWorker): SpriteTransport {
  const client = new SpritesClient(token)
  return {
    async execute(name, payload, signal) {
      signal?.throwIfAborted()
      const sprite = await privateSprite(client, name)
      return runWorker(sprite, payload, worker, signal)
    },
  }
}

export function createFlyAgentRunner(token: string, openRouterBaseUrl?: string): AgentRunner {
  const mock = createSpriteRunner(createFlySpriteTransport(token))
  const pi = createFlySpriteTransport(token, piWorker)
  return async (input, signal) => {
    if (input.mode !== 'pi') return mock(input, signal)
    if (!openRouterBaseUrl || !input.model) throw new AgentExecutionError('The Fly OpenRouter connector or model is unavailable.')
    const raw = await pi.execute(input.spriteName, JSON.stringify({
      baseUrl: openRouterBaseUrl, model: input.model, basePrompt: input.basePrompt, context: input.context,
    }), signal)
    const result = piResultSchema.parse(JSON.parse(raw))
    if (result.failure === 'openrouter_key_limit') throw new AgentExecutionError('OpenRouter rejected the connector key’s spending limit.')
    if (result.failure === 'openrouter_training_policy') throw new AgentExecutionError('OpenRouter blocked this provider under your privacy settings.')
    if (result.status === 429) throw new AgentExecutionError('OpenRouter rate limited this run.')
    if (result.status === 401 || result.status === 403) throw new AgentExecutionError('Fly or OpenRouter denied connector access.')
    if (result.status === 404) throw new AgentExecutionError('OpenRouter could not route this model or connector endpoint.')
    if (result.code !== 0 || result.stopReason !== 'stop' || !result.reply) throw new AgentExecutionError('Pi did not return a completed answer.')
    return result.reply
  }
}

export function createSpriteRunner(transport: SpriteTransport): AgentRunner {
  return async ({ spriteName, agent, basePrompt, mode, context }, signal) => {
    const result = await transport.execute(spriteName, JSON.stringify({ agent, basePrompt, mode, context }), signal)
    return resultSchema.parse(JSON.parse(result)).reply
  }
}
