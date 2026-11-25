import { readFileSync } from 'node:fs'
import Database from 'better-sqlite3'
import { SpritesClient } from '@fly/sprites'

const bootstrap = `
let input = ''
for await (const chunk of process.stdin.setEncoding('utf8')) input += chunk
const { source, config } = JSON.parse(input)
const probe = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))
console.log(JSON.stringify(await probe.runProbe(config)))
`

function remoteProbe(sprite, payload) {
  return new Promise((resolve, reject) => {
    const command = sprite.spawn('node', ['--input-type=module', '-e', bootstrap])
    const timer = setTimeout(() => {
      command.close()
      reject(new Error('Sprite probe timed out'))
    }, 90_000)
    let output = ''
    let diagnostics = ''
    command.once('spawn', () => command.stdin.end(payload))
    command.stdout.setEncoding('utf8').on('data', chunk => { output += chunk })
    command.stderr.setEncoding('utf8').on('data', chunk => { diagnostics = (diagnostics + chunk).slice(-2000) })
    command.on('error', error => {
      clearTimeout(timer)
      reject(error)
    })
    command.once('exit', code => {
      clearTimeout(timer)
      if (code !== 0) reject(new Error('Sprite probe exited ' + code + (
        diagnostics.includes('Use the Fly OpenRouter connector base URL') ? ': check the Fly gateway URL' : ''
      )))
      else {
        try { resolve(JSON.parse(output)) }
        catch { reject(new Error('Sprite probe returned invalid JSON')) }
      }
    })
  })
}

try {
  try { process.loadEnvFile() } catch (error) { if (error.code !== 'ENOENT') throw error }
  const token = process.env.SPRITES_API_TOKEN?.trim()
  const fixture = process.argv.includes('--fixture')
  const provider = process.argv.includes('--deepseek-only') ? 'deepseek' : undefined
  const baseUrl = fixture ? undefined : process.env.OPENROUTER_BASE_URL?.trim()
  if (!token || (!fixture && !baseUrl)) {
    throw new Error('Set SPRITES_API_TOKEN and, for live runs, OPENROUTER_BASE_URL in backend/.env')
  }

  const database = new Database(process.env.DATABASE_PATH || 'data/app.db', { readonly: true, fileMustExist: true })
  let name
  try {
    const sprites = database.prepare('SELECT DISTINCT sprite_name AS name FROM workspaces WHERE sprite_name IS NOT NULL').all()
    name = process.env.PI_SPIKE_SPRITE || (sprites.length === 1 ? sprites[0].name : undefined)
  } finally {
    database.close()
  }
  if (!name) throw new Error('Set PI_SPIKE_SPRITE to an existing private Sprite if the database does not identify exactly one.')

  const sprite = await new SpritesClient(token).getSprite(name)
  if (sprite.urlSettings?.auth !== 'sprite') throw new Error('The probe requires a private Sprite.')
  const source = readFileSync(new URL('../src/sprites/pi-worker.mjs', import.meta.url), 'utf8')
  const model = fixture ? 'fixture-model' : process.env.OPENROUTER_MODEL?.trim() || 'openrouter/free'
  const result = await remoteProbe(sprite, JSON.stringify({ source, config: { baseUrl, model, provider } }))
  console.log(JSON.stringify(result, null, 2))
  if (result.code !== 0 || !result.grounded || !['read_thread', 'list_saved_links'].every(name => result.usedTools.includes(name))) {
    throw new Error('Pi did not complete the expected tool calls and grounded reply.')
  }
} catch (error) {
  const knownErrors = /^(Set |The probe |Sprite probe |Pi did )/
  console.error(knownErrors.test(error.message) ? error.message : `Pi spike failed (${error.name}).`)
  process.exitCode = 1
}
