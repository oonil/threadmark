import { serve } from '@hono/node-server'
import { createApp } from './app.js'
import { openDatabase } from './db/client.js'
import { loadEnv } from './config/env.js'

const env = loadEnv(process.env)
const database = openDatabase(env.DATABASE_PATH)
const app = createApp(database)

const server = serve({ fetch: app.fetch, port: env.PORT }, ({ port }) => {
  console.log(`Go Fly backend listening on port ${port}`)
})

server.once('close', () => database.close())
process.once('SIGINT', () => server.close())
process.once('SIGTERM', () => server.close())
