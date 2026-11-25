import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { APIError, SpritesClient, type Sprite } from '@fly/sprites'
import { z } from 'zod'
import type { AgentRunner } from '../modules/agents/agents.runner.js'

const workerSource = readFileSync(new URL('./reader-worker.mjs', import.meta.url), 'utf8')
const workerVersion = createHash('sha256').update(workerSource).digest('hex').slice(0, 16)
const resultSchema = z.object({ reply: z.string().min(1).max(4_000) })
const bootstrap = `
import { mkdir, rename, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { pathToFileURL } from 'node:url'

const [version, source] = process.argv.slice(1)
const dir = homedir() + '/.threadmark'
const file = dir + '/reader-' + version + '.mjs'
await mkdir(dir, { recursive: true, mode: 0o700 })
try {
  await stat(file)
} catch (error) {
  if (error.code !== 'ENOENT') throw error
  const temporary = file + '.' + process.pid + '.tmp'
  await writeFile(temporary, source, { mode: 0o600 })
  await rename(temporary, file)
}
await import(pathToFileURL(file).href)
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

function runWorker(sprite: Sprite, payload: string, signal?: AbortSignal) {
  const deadline = AbortSignal.timeout(45_000)
  const stop = signal ? AbortSignal.any([signal, deadline]) : deadline
  stop.throwIfAborted()
  return new Promise<string>((resolve, reject) => {
    const command = sprite.spawn('node', ['--input-type=module', '-e', bootstrap, workerVersion, workerSource])
    let output = ''
    const fail = () => {
      stop.removeEventListener('abort', fail)
      command.close()
      reject(new Error('The Sprite worker did not complete'))
    }
    stop.addEventListener('abort', fail, { once: true })
    command.on('error', fail)
    command.once('spawn', () => {
      if (stop.aborted) fail()
      else command.stdin.end(payload)
    })
    command.stdout.setEncoding('utf8').on('data', (chunk: string) => {
      output += chunk
      if (output.length > 16_000) fail()
    })
    command.stderr.resume()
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
    async execute(name, payload, signal) {
      signal?.throwIfAborted()
      const sprite = await privateSprite(client, name)
      return runWorker(sprite, payload, signal)
    },
  }
}

export function createSpriteRunner(transport: SpriteTransport): AgentRunner {
  return async ({ spriteName, agent, basePrompt, mode, context }, signal) => {
    const result = await transport.execute(spriteName, JSON.stringify({ agent, basePrompt, mode, context }), signal)
    return resultSchema.parse(JSON.parse(result)).reply
  }
}
