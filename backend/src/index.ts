import { serve } from '@hono/node-server'
import { createApp } from './app.js'
import { openDatabase } from './db/client.js'
import { loadEnv } from './config/env.js'
import { serveFrontend } from './frontend.js'
import { createTigrisStorage } from './modules/files/files.storage.js'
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
  ? createFlyAgentRunner(env.SPRITES_API_TOKEN, env.OPENAI_BASE_URL)
  : undefined
const storage = env.BUCKET_NAME && env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY
  ? createTigrisStorage({
    bucket: env.BUCKET_NAME, endpoint: env.AWS_ENDPOINT_URL_S3, region: env.AWS_REGION,
    accessKeyId: env.AWS_ACCESS_KEY_ID, secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
    direct: env.TIGRIS_DIRECT_UPLOADS === 'true',
  })
  : undefined
const app = createApp(database, { storage, agentRunner, adminResetToken: env.ADMIN_RESET_TOKEN, spriteName: env.SPRITE_NAME, piModel: env.OPENAI_BASE_URL && env.OPENAI_MODEL || undefined,
  signal: shutdown.signal, trustFlyProxy: Boolean(env.FLY_APP_NAME) })
if (env.FRONTEND_DIST) serveFrontend(app, env.FRONTEND_DIST)

const server = serve({ fetch: app.fetch, hostname: '0.0.0.0', port: env.PORT }, ({ port }) => {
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
