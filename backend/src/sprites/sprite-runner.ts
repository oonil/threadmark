import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { APIError, SpritesClient, type Sprite } from '@fly/sprites'
import { z } from 'zod'
import type { RunProgress } from '../shared/types.js'
import { AgentExecutionError, type AgentRunner } from '../modules/agents/agents.runner.js'

const workerSource = readFileSync(new URL('./pi-worker.mjs', import.meta.url), 'utf8')
const workerVersion = createHash('sha256').update(workerSource).digest('hex').slice(0, 16)
const resultSchema = z.object({ reply: z.string().min(1).max(4_000) })
const piResultSchema = z.object({
  reply: z.string(), status: z.number().nullable(), failure: z.string().nullable(),
  code: z.number().nullable(), stopReason: z.string().nullable(),
})
type Report = (progress: RunProgress) => void
const eventPrefix = 'threadmark-event '
const workerEvent = z.object({
  stage: z.enum(['pi_started', 'model_requested', 'model_responded', 'read_thread', 'list_saved_links',
    'reading_saved_page', 'read_saved_page', 'saved_page_failed', 'pi_finished', 'pi_start_failed', 'connector_unreachable', 'invalid_model_request', 'request_limit']),
  statusCode: z.number().int().min(100).max(599).optional(),
})
const bootstrap = `
import { mkdir, rename, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { pathToFileURL } from 'node:url'

const [version] = process.argv.slice(1)
let input = ''
for await (const chunk of process.stdin.setEncoding('utf8')) {
  input += chunk
  if (input.length > 100_000) throw new Error('Pi input exceeded its limit')
}
const { source, payload } = JSON.parse(input)
const dir = homedir() + '/.threadmark'
const file = dir + '/pi-' + version + '.mjs'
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
console.log(JSON.stringify(await worker.runPiTask(payload, event => console.error(${JSON.stringify(eventPrefix)} + JSON.stringify(event)))))
`

export interface SpriteTransport {
  execute(name: string, payload: string, signal?: AbortSignal, report?: Report): Promise<string>
}

async function privateSprite(client: SpritesClient, name: string, report?: Report) {
  try {
    const sprite = await client.getSprite(name)
    if (sprite.urlSettings?.auth !== 'sprite') throw new Error('Expected a private Sprite')
    report?.({ stage: 'sprite_reused' })
    return sprite
  } catch (error) {
    if (!(error instanceof APIError) || error.statusCode !== 404) throw error
    report?.({ stage: 'sprite_provisioning' })
    const sprite = await client.createSprite(name, { urlSettings: { auth: 'sprite', privateAccess: 'admins' } })
    report?.({ stage: 'sprite_created' })
    return sprite
  }
}

function runWorker(sprite: Sprite, payload: string, signal?: AbortSignal, report?: Report) {
  const deadline = AbortSignal.timeout(90_000)
  const stop = signal ? AbortSignal.any([signal, deadline]) : deadline
  stop.throwIfAborted()
  return new Promise<string>((resolve, reject) => {
    const args = ['--input-type=module', '-e', bootstrap, workerVersion]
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
      else {
        report?.({ stage: 'worker_started' })
        command.stdin.end(JSON.stringify({ source: workerSource, payload: JSON.parse(payload) }))
      }
    })
    command.stdout.setEncoding('utf8').on('data', (chunk: string) => {
      output += chunk
      if (output.length > 32_000) fail()
    })
    let stderr = ''
    command.stderr.setEncoding('utf8').on('data', (chunk: string) => {
      const lines = (stderr + chunk).split('\n')
      stderr = (lines.pop() ?? '').slice(0, 1024)
      for (const line of lines) {
        if (!line.startsWith(eventPrefix) || line.length > 1024) continue
        let event: unknown
        try { event = JSON.parse(line.slice(eventPrefix.length)) } catch { continue }
        const parsed = workerEvent.safeParse(event)
        if (parsed.success) report?.(parsed.data)
      }
    })
    command.once('exit', (code: number) => {
      stop.removeEventListener('abort', fail)
      if (code === 0) resolve(output)
      else fail()
    })
  })
}

export function createFlySpriteTransport(token: string): SpriteTransport {
  const client = new SpritesClient(token)
  return {
    async execute(name, payload, signal, report) {
      signal?.throwIfAborted()
      report?.({ stage: 'sprite_connecting' })
      const sprite = await privateSprite(client, name, report).catch(() => {
        throw new AgentExecutionError('The backend could not connect to or provision the private Sprite.')
      })
      return runWorker(sprite, payload, signal, report)
    },
  }
}

export function createFlyAgentRunner(token: string, openRouterBaseUrl?: string): AgentRunner {
  const pi = createFlySpriteTransport(token)
  return async (input, signal, report) => {
    const mock = input.mode === 'mock'
    if (!openRouterBaseUrl || !input.model) {
      throw new AgentExecutionError('The Fly OpenRouter connector or model is unavailable.')
    }
    const raw = await pi.execute(input.spriteName, JSON.stringify({
      baseUrl: openRouterBaseUrl,
      model: input.model,
      basePrompt: mock ? 'Answer the user directly and briefly. Do not use tools for simple greetings or questions about your capabilities.' : input.basePrompt,
      context: input.context,
    }), signal, report)
    const result = piResultSchema.parse(JSON.parse(raw))
    if (result.failure === 'openrouter_key_limit') throw new AgentExecutionError('OpenRouter rejected the connector key’s spending limit.')
    if (result.failure === 'openrouter_training_policy') throw new AgentExecutionError('OpenRouter blocked this provider under your privacy settings.')
    if (result.failure === 'pi_start_failed') throw new AgentExecutionError('Pi could not start inside the Sprite.')
    if (result.failure === 'request_limit') throw new AgentExecutionError('Pi reached its model request limit before answering.')
    if (result.failure === 'invalid_model_request') throw new AgentExecutionError('Pi sent an unsupported model or tool request.')
    if (result.failure === 'connector_unreachable') throw new AgentExecutionError('The Fly OpenRouter connector timed out or disconnected.')
    if (result.status === 402) throw new AgentExecutionError('OpenRouter rejected the request for insufficient credits.')
    if (result.status === 429) throw new AgentExecutionError('OpenRouter rate limited this run.')
    if (result.status === 401 || result.status === 403) throw new AgentExecutionError('Fly or OpenRouter denied connector access.')
    if (result.status === 404) throw new AgentExecutionError('OpenRouter could not route this model or connector endpoint.')
    if (result.status && result.status >= 400) throw new AgentExecutionError(`The connector returned HTTP ${result.status}.`)
    if (result.stopReason === 'length') throw new AgentExecutionError('The model hit its output limit before finishing.')
    if (result.code === null || result.stopReason === 'aborted') throw new AgentExecutionError('Pi was interrupted or timed out.')
    if (result.code !== 0) throw new AgentExecutionError('The Pi process exited before completing the run.')
    if (result.stopReason === 'error') throw new AgentExecutionError('Pi reported a model or response-format error.')
    if (result.stopReason !== 'stop') throw new AgentExecutionError('Pi stopped before producing a final answer.')
    if (!result.reply) throw new AgentExecutionError('The model finished without returning answer text.')
    return result.reply
  }
}

export function createSpriteRunner(transport: SpriteTransport): AgentRunner {
  return async ({ spriteName, agent, basePrompt, mode, context }, signal, report) => {
    const result = await transport.execute(spriteName, JSON.stringify({ agent, basePrompt, mode, context }), signal, report)
    return resultSchema.parse(JSON.parse(result)).reply
  }
}
