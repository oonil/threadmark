import { serve } from '@hono/node-server'
import { createApp } from './app.js'
import { openDatabase } from './db/client.js'
import { loadEnv } from './config/env.js'
import { createFlyAgentRunner } from './sprites/sprite-runner.js'

try {
  process.loadEnvFile()
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
}

const env = loadEnv(process.env)
const database = openDatabase(env.DATABASE_PATH)
const shutdown = new AbortController()
const agentRunner = env.SPRITES_API_TOKEN
  ? createFlyAgentRunner(env.SPRITES_API_TOKEN, env.OPENROUTER_BASE_URL)
  : undefined
const app = createApp(database, { agentRunner, piModel: env.OPENROUTER_BASE_URL && env.OPENROUTER_MODEL || undefined,
  signal: shutdown.signal, trustFlyProxy: Boolean(env.FLY_APP_NAME) })

const server = serve({ fetch: app.fetch, port: env.PORT }, ({ port }) => {
  console.log(`Threadmark backend listening on port ${port}`)
})

server.once('close', () => {
  shutdown.abort()
  database.close()
})

function stop() {
  shutdown.abort()
  server.close()
}

process.once('SIGINT', stop)
process.once('SIGTERM', stop)
