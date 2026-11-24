import { Hono } from 'hono'

export const app = new Hono()

app.get('/api/health', (context) => context.json({ ok: true }))

app.notFound((context) =>
  context.json({ error: { code: 'NOT_FOUND', message: 'Route not found' } }, 404),
)

app.onError((_error, context) =>
  context.json({ error: { code: 'INTERNAL', message: 'Internal server error' } }, 500),
)
