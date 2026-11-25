import { getConnInfo } from '@hono/node-server/conninfo'
import type { Context } from 'hono'
import type { z } from 'zod'
import type { WorkspaceEnv } from '../../middleware/workspace.js'
import type { FilesService } from './files.service.js'
import type { uploadBody } from './files.schemas.js'

type FileContext = Context<WorkspaceEnv, '/channels/:channelId/files/:fileId'>
type StartContext = Context<WorkspaceEnv, '/channels/:channelId/files', { out: { json: z.output<typeof uploadBody> } }>

export function createFilesController(files: FilesService, trustFlyProxy: boolean) {
  const ref = (context: FileContext) =>
    [context.get('workspaceId'), context.req.param('channelId'), context.req.param('fileId')] as const
  return {
    async start(context: StartContext) {
      const { filename, size } = context.req.valid('json')
      const channel = context.req.param('channelId')
      let address = trustFlyProxy ? context.req.header('Fly-Client-IP') : undefined
      if (!address) {
        try { address = getConnInfo(context).remote.address } catch { /* Tests have no socket. */ }
      }
      const result = await files.start(context.get('workspaceId'), channel, filename, size, address || 'local')
      context.header('Cache-Control', 'no-store')
      return context.json({
        ...result,
        uploadUrl: result.uploadUrl ?? `${new URL(context.req.url).pathname}/${result.id}`,
      }, 201)
    },
    async put(context: FileContext) {
      await files.put(...ref(context), context.req.raw.body)
      return context.body(null, 204)
    },
    async complete(context: FileContext) {
      return context.json(await files.complete(...ref(context)))
    },
    discard(context: FileContext) {
      files.discard(...ref(context))
      return context.body(null, 204)
    },
    async download(context: FileContext) {
      const url = await files.download(...ref(context))
      context.header('Cache-Control', 'private, no-store')
      context.header('Referrer-Policy', 'no-referrer')
      return context.redirect(url, 302)
    },
  }
}
