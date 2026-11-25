import { Hono } from 'hono'
import { createMiddleware } from 'hono/factory'
import type { WorkspaceEnv } from '../../middleware/workspace.js'
import type { ChannelsService } from '../channels/channels.service.js'
import { validateJson } from '../../shared/validate.js'
import type { createMessagesController } from './messages.controller.js'
import { messageBody } from './messages.schemas.js'

export function createMessagesRoutes(
  controller: ReturnType<typeof createMessagesController>,
  channels: ChannelsService,
) {
  const path = '/channels/:channelId/messages'
  const checkChannel = createMiddleware<WorkspaceEnv, typeof path>(async (context, next) => {
    channels.assertExists(context.get('workspaceId'), context.req.param('channelId'))
    await next()
  })
  return new Hono<WorkspaceEnv>()
    .use(path, checkChannel)
    .delete('/channels/:channelId/messages/:messageId', checkChannel, controller.remove)
    .get(path, controller.list)
    .post(path, validateJson(messageBody, 'Invalid message body or parent'), controller.create)
}
