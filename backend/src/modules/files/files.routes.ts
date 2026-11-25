import { Hono } from 'hono'
import { createMiddleware } from 'hono/factory'
import type { WorkspaceEnv } from '../../middleware/workspace.js'
import { validateJson } from '../../shared/validate.js'
import type { ChannelsService } from '../channels/channels.service.js'
import type { createFilesController } from './files.controller.js'
import { uploadBody } from './files.schemas.js'

export function createFilesRoutes(controller: ReturnType<typeof createFilesController>, channels: ChannelsService) {
  const check = createMiddleware<WorkspaceEnv, '/channels/:channelId/files'>(async (context, next) => {
    channels.assertExists(context.get('workspaceId'), context.req.param('channelId'))
    await next()
  })
  return new Hono<WorkspaceEnv>()
    .post('/channels/:channelId/files', check, validateJson(uploadBody, 'Choose a file of up to 5 MiB'), controller.start)
    .put('/channels/:channelId/files/:fileId', check, controller.put)
    .delete('/channels/:channelId/files/:fileId', check, controller.discard)
    .post('/channels/:channelId/files/:fileId/complete', check, controller.complete)
    .get('/channels/:channelId/files/:fileId/download', check, controller.download)
}
