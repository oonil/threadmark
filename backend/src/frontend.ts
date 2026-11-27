import { statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { serveStatic } from '@hono/node-server/serve-static'
import type { Hono } from 'hono'

export function serveFrontend(app: Hono, directory: string) {
  const root = resolve(directory)
  if (!statSync(join(root, 'index.html'), { throwIfNoEntry: false })?.isFile()) {
    throw new Error('FRONTEND_DIST must point to a built frontend containing index.html')
  }

  const staticFiles = serveStatic({ root })
  const index = serveStatic({ root, path: 'index.html' })
  app.use('*', (context, next) => {
    const { path } = context.req
    if (path === '/api' || path.startsWith('/api/')) return next()
    return staticFiles(context, next)
  })
  app.use('*', (context, next) => {
    const { path } = context.req
    if (path === '/api' || path.startsWith('/api/') ||
        path === '/assets' || path.startsWith('/assets/') || extname(path) ||
        !context.req.header('Accept')?.includes('text/html')) return next()
    return index(context, next)
  })
}
