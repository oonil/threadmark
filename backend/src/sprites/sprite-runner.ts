import { createHash } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { readFileSync } from 'node:fs'
import { APIError, SpritesClient, type Sprite } from '@fly/sprites'
import { z } from 'zod'
import type { RunProgress } from '../shared/types.js'
import { AgentExecutionError, runDeadlineMs, type AgentRunner, type RunLocation } from '../modules/agents/agents.runner.js'

const workerSource = readFileSync(new URL('./pi-worker.mjs', import.meta.url), 'utf8')
const workerVersion = createHash('sha256').update(workerSource).digest('hex').slice(0, 16)
const resultSchema = z.object({ reply: z.string().min(1).max(4_000) })
const piResultSchema = z.object({
  version: z.literal(1), runId: z.string(),
  reply: z.string().max(4_000), status: z.number().int().min(100).max(599).nullable(), failure: z.string().nullable(),
  code: z.number().nullable(), stopReason: z.string().nullable(),
  artifact: z.object({
    filename: z.string().max(180).regex(/^[^\x2f\x5c\p{Cc}\p{Cs}]+\.(txt|md|csv)$/iu),
    text: z.string().refine(text => Buffer.byteLength(text) <= 64 * 1024),
  }).optional(),
})
type Report = (progress: RunProgress) => void
const eventPrefix = 'threadmark-event '
const workerEvent = z.object({
  stage: z.enum(['pi_installing', 'pi_started', 'model_requested', 'model_responded', 'read_thread', 'list_saved_links',
    'reading_saved_page', 'read_saved_page', 'list_attachments', 'read_attachment', 'write_attachment', 'saved_page_failed', 'pi_finished', 'pi_start_failed', 'connector_timeout', 'connector_stream_interrupted', 'connector_unreachable', 'invalid_model_request', 'request_limit', 'checking_scope', 'outside_scope', 'scope_check_failed']),
  statusCode: z.number().int().min(100).max(599).optional(),
})
const resultPath = `
const [runId, , workspaceId] = process.argv.slice(1)
if (!/^[A-Za-z0-9_-]{12}$/.test(runId) || (workspaceId && !/^[A-Za-z0-9_-]{12}$/.test(workspaceId))) {
  throw new Error('Invalid run location')
}
const dir = homedir() + '/.threadmark'
const runDirectory = workspaceId ? dir + '/workspaces/' + workspaceId + '/runs/' + runId : undefined
const resultDir = runDirectory ?? dir + '/results-v1'
const resultPath = runDirectory ? runDirectory + '/result.json' : resultDir + '/' + runId + '.json'
`

const resultCommand = `
import { readFile, rm, unlink } from 'node:fs/promises'
import { homedir } from 'node:os'
${resultPath}
try {
  if (process.argv[2] === 'remove') {
    if (runDirectory) await rm(runDirectory, { recursive: true, force: true })
    else await unlink(resultPath)
  } else process.stdout.write(await readFile(resultPath, 'utf8'))
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}
`

const bootstrap = `
import { spawnSync } from 'node:child_process'
import { mkdir, rename, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { pathToFileURL } from 'node:url'

${resultPath}
const version = process.argv[2]
let input = ''
for await (const chunk of process.stdin.setEncoding('utf8')) {
  input += chunk
  if (input.length > 100_000) throw new Error('Pi input exceeded its limit')
}
const { source, payload } = JSON.parse(input)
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
process.env.PATH = dir + '/runtime/bin:' + process.env.PATH
const piAvailable = () => spawnSync('pi', ['--version'], { stdio: 'ignore', timeout: 5_000 }).status === 0
let ready = piAvailable()
if (!ready) {
  console.error(${JSON.stringify(eventPrefix)} + JSON.stringify({ stage: 'pi_installing' }))
  const install = spawnSync('npm', ['install', '--global', '--prefix', dir + '/runtime', '--ignore-scripts',
    '--no-audit', '--no-fund', '@earendil-works/pi-coding-agent@1.5.1'], { stdio: 'ignore', timeout: 45_000, killSignal: 'SIGKILL' })
  ready = install.status === 0 && piAvailable()
}
const { code, stopReason, reply, status, failure, artifact } = ready ? await worker.runPiTask(
  { ...payload, runDirectory }, event => console.error(${JSON.stringify(eventPrefix)} + JSON.stringify(event)),
).catch(() => ({ code: null, stopReason: null, reply: '', status: null, failure: 'worker_failed', artifact: undefined }))
  : { code: null, stopReason: null, reply: '', status: null, failure: 'pi_install_failed', artifact: undefined }
const completed = code === 0 && stopReason === 'stop' && Boolean(reply)
const result = JSON.stringify({
  version: 1, runId, code, stopReason, status, failure, reply: completed ? reply : '', artifact: completed ? artifact : undefined,
})
await mkdir(resultDir, { recursive: true, mode: 0o700 })
const temporary = resultPath + '.' + process.pid + '.tmp'
await writeFile(temporary, result, { mode: 0o600 })
await rename(temporary, resultPath)
console.log(result)
`

export interface SpriteTransport {
  execute(name: string, payload: string, signal?: AbortSignal, report?: Report): Promise<string>
}

async function privateSprite(client: SpritesClient, name: string, report?: Report) {
  const sprite = await client.getSprite(name).then(sprite => {
    report?.({ stage: 'sprite_reused' })
    return sprite
  }, async error => {
    if (!(error instanceof APIError) || error.statusCode !== 404) throw error
    report?.({ stage: 'sprite_provisioning' })
    try {
      return await client.createSprite(name, { urlSettings: { auth: 'sprite' } })
    } catch (creationError) {
      if (!(creationError instanceof APIError) || creationError.statusCode !== 409) throw creationError
      return client.getSprite(name)
    }
  })
  if (sprite.urlSettings?.auth !== 'sprite') throw new Error('Expected a private Sprite')
  return sprite
}

function runWorker(sprite: Sprite, location: RunLocation, payload: string, signal?: AbortSignal, report?: Report) {
  const remaining = (location.startedAt ?? Date.now()) + runDeadlineMs - Date.now()
  if (remaining <= 0) throw new AgentExecutionError('The Sprite run reached its deadline.')
  const deadline = AbortSignal.timeout(remaining)
  const stop = signal ? AbortSignal.any([signal, deadline]) : deadline
  stop.throwIfAborted()
  return new Promise<string>((resolve, reject) => {
    const args = ['--input-type=module', '-e', bootstrap, location.runId, workerVersion, location.workspaceId ?? '']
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
      if (output.length > 500_000) fail()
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

function parseResult(raw: string, runId: string) {
  const result = piResultSchema.parse(JSON.parse(raw))
  if (result.runId !== runId) throw new Error('Sprite returned a different run')
  return result
}

export async function recheckSpriteResult(
  read: (signal: AbortSignal) => Promise<string>,
  location: RunLocation,
  signal?: AbortSignal,
  report?: Report,
) {
  report?.({ stage: 'checking_sprite_result' })
  const deadline = (location.startedAt ?? Date.now()) + runDeadlineMs
  // Allow one bounded read even if the backend restarted after the deadline.
  const stop = AbortSignal.timeout(Math.max(5_000, deadline - Date.now()))
  const combined = signal ? AbortSignal.any([stop, signal]) : stop
  do {
    combined.throwIfAborted()
    try {
      const check = AbortSignal.any([combined, AbortSignal.timeout(5_000)])
      const output = await read(check)
      if (output) return parseResult(output, location.runId)
    } catch {
      signal?.throwIfAborted()
    }
    const wait = Math.min(2_000, deadline - Date.now())
    if (wait <= 0 || combined.aborted) break
    await delay(wait, undefined, { signal: combined }).catch(() => undefined)
  } while (!combined.aborted)
  signal?.throwIfAborted()
  throw new AgentExecutionError('The Sprite connection was lost and no final result could be recovered.')
}

function completedReply(result: z.infer<typeof piResultSchema>) {
  if (result.code === 0 && result.stopReason === 'stop' && result.reply.trim()) {
    return result.artifact ? { reply: result.reply, artifact: result.artifact } : result.reply
  }
  if (result.failure === 'openrouter_key_limit') throw new AgentExecutionError('OpenRouter rejected the connector key’s spending limit.')
  if (result.failure === 'openrouter_training_policy') throw new AgentExecutionError('OpenRouter blocked this provider under your privacy settings.')
  if (result.failure === 'scope_check_failed') throw new AgentExecutionError('Could not verify whether this request fits the agent’s role.')
  if (result.failure === 'worker_failed') throw new AgentExecutionError('The Sprite worker failed before Pi produced an answer.')
  if (result.failure === 'pi_install_failed') throw new AgentExecutionError('The shared Sprite could not install Pi.')
  if (result.failure === 'pi_start_failed') throw new AgentExecutionError('Pi could not start inside the Sprite.')
  if (result.failure === 'request_limit') throw new AgentExecutionError('Pi reached its model request limit before answering.')
  if (result.failure === 'invalid_model_request') throw new AgentExecutionError('Pi sent an unsupported model or tool request.')
  if (result.failure === 'connector_timeout') throw new AgentExecutionError('The Fly OpenAI model request timed out.')
  if (result.failure === 'connector_stream_interrupted') throw new AgentExecutionError('The OpenAI response stream ended before Pi received a final answer.')
  if (result.failure === 'connector_unreachable') throw new AgentExecutionError('The Sprite could not reach the Fly OpenAI connector.')
  if (result.status === 402 || result.failure === 'insufficient_quota') throw new AgentExecutionError('OpenAI reported insufficient API quota. Check billing for the connector’s OpenAI project.')
  if (result.status === 429) throw new AgentExecutionError('OpenAI rate limited this run.')
  if (result.status === 401 || result.status === 403) throw new AgentExecutionError('Fly or OpenAI denied connector access.')
  if (result.status === 404) throw new AgentExecutionError('The OpenAI model or connector endpoint was not found.')
  if (result.status && result.status >= 400) throw new AgentExecutionError(`The connector returned HTTP ${result.status}.`)
  if (result.stopReason === 'length') throw new AgentExecutionError('The model hit its output limit before finishing.')
  if (result.code === null || result.stopReason === 'aborted') throw new AgentExecutionError('Pi was interrupted or timed out.')
  if (result.code !== 0) throw new AgentExecutionError('The Pi process exited before completing the run.')
  if (result.stopReason === 'error') throw new AgentExecutionError('Pi reported a model or response-format error.')
  if (result.stopReason !== 'stop') throw new AgentExecutionError('Pi stopped before producing a final answer.')
  throw new AgentExecutionError('The model finished without returning answer text.')
}

export function createFlyAgentRunner(token: string, openAIBaseUrl?: string): AgentRunner {
  const client = new SpritesClient(token)
  const recoveryClient = new SpritesClient(token, { timeout: 5_000 })

  async function savedResult(location: RunLocation, operation: 'read' | 'remove', signal?: AbortSignal) {
    signal?.throwIfAborted()
    const sprite = await recoveryClient.getSprite(location.spriteName)
    signal?.throwIfAborted()
    if (sprite.urlSettings?.auth !== 'sprite') throw new Error('Expected a private Sprite')
    const result = await sprite.execFile('node', ['--input-type=module', '-e', resultCommand, location.runId, operation, location.workspaceId ?? ''], {
      signal, maxBuffer: 500_000,
    })
    if (result.exitCode !== 0) throw new Error('Could not access the saved Sprite result')
    return result.stdout.toString()
  }

  const recover: NonNullable<AgentRunner['recover']> = async (location, signal, report) =>
    completedReply(await recheckSpriteResult(check => savedResult(location, 'read', check), location, signal, report))

  const run: AgentRunner = async (input, signal, report) => {
    if (!openAIBaseUrl || !input.model) {
      throw new AgentExecutionError('The Fly OpenAI connector or model is unavailable.')
    }
    signal?.throwIfAborted()
    report?.({ stage: 'sprite_connecting' })
    const sprite = await privateSprite(client, input.spriteName, report).catch(() => {
      throw new AgentExecutionError('Could not access or create the private shared Sprite. Check SPRITE_NAME and the Sprites token permissions.')
    })
    let result
    try {
      const raw = await runWorker(sprite, input, JSON.stringify({
        baseUrl: openAIBaseUrl,
        model: input.model,
        basePrompt: input.mode === 'mock'
          ? 'Answer the user directly and briefly. Do not use tools for simple greetings or questions about your capabilities.'
          : input.basePrompt,
        context: input.context, settings: input.settings, personaOnly: input.agent === 'uncle',
      }), signal, report)
      result = parseResult(raw, input.runId)
    } catch {
      return recover(input, signal, report)
    }
    return completedReply(result)
  }
  run.recover = recover
  run.cleanup = async location => {
    await savedResult(location, 'remove', AbortSignal.timeout(5_000)).catch(error => {
      if (!(error instanceof APIError) || error.statusCode !== 404) throw error
    })
  }
  return run
}

export function createSpriteRunner(transport: SpriteTransport): AgentRunner {
  return async ({ spriteName, agent, basePrompt, mode, context }, signal, report) => {
    const result = await transport.execute(spriteName, JSON.stringify({ agent, basePrompt, mode, context }), signal, report)
    return resultSchema.parse(JSON.parse(result)).reply
  }
}
