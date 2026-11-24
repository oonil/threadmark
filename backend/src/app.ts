import type Database from 'better-sqlite3'
import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { AppError, createCore } from './services/core.js'

const channelBody = z.object({ name: z.string().trim().min(1).max(40).regex(/^[a-z0-9-]+$/) })
const messageBody = z.object({ body: z.string().min(1).max(8000), parentId: z.string().optional() })

export function createApp(database: Database.Database) {
  const core = createCore(database)
  const app = new Hono()

  app.get('/api/health', (context) => context.json({ ok: true }))
  app.post('/api/workspaces', (context) => context.json(core.createWorkspace(), 201))

  const workspace = new Hono<{ Variables: { workspaceId: string } }>()
  workspace.use('*', async (context, next) => {
    context.set('workspaceId', core.workspaceId(context.req.param('key') ?? ''))
    await next()
  })
  workspace.get('/', (context) =>
    context.json({ channels: core.listChannels(context.get('workspaceId')), agents: [] }),
  )
  workspace.post('/channels', zValidator('json', channelBody, (result) => {
    if (!result.success) throw new AppError('BAD_REQUEST', 'Invalid channel name')
  }), (context) => {
    const { name } = context.req.valid('json')
    return context.json(core.createChannel(context.get('workspaceId'), name), 201)
  })

  const messagesPath = '/channels/:channelId/messages'
  workspace.use(messagesPath, async (context, next) => {
    core.checkChannel(context.get('workspaceId'), context.req.param('channelId') ?? '')
    await next()
  })
  workspace.get(messagesPath, (context) => context.json({
    messages: core.listMessages(context.req.param('channelId'), context.req.query('parentId') ?? null),
  }))
  workspace.post(messagesPath, zValidator('json', messageBody, (result) => {
    if (!result.success) throw new AppError('BAD_REQUEST', 'Invalid message body or parent')
  }), (context) => {
    const { body, parentId } = context.req.valid('json')
    const message = core.createMessage(context.req.param('channelId'), parentId ?? null, body)
    return context.json({ message, agentReply: null }, 201)
  })
  app.route('/api/w/:key', workspace)

  app.notFound((context) =>
    context.json({ error: { code: 'NOT_FOUND', message: 'Route not found' } }, 404),
  )
  app.onError((error, context) => {
    if (error instanceof AppError) {
      return context.json({ error: { code: error.code, message: error.message } },
        error.code === 'NOT_FOUND' ? 404 : 400)
    }
    if ('status' in error && error.status === 400) {
      return context.json({ error: { code: 'BAD_REQUEST', message: 'Invalid request' } }, 400)
    }
    return context.json({ error: { code: 'INTERNAL', message: 'Internal server error' } }, 500)
  })

  return app
}
