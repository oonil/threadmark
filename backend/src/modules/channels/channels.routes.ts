import { Hono } from 'hono'
import type { WorkspaceEnv } from '../../middleware/workspace.js'
import { validateJson } from '../../shared/validate.js'
import type { createChannelsController } from './channels.controller.js'
import { channelBody, channelChanges } from './channels.schemas.js'

export function createChannelsRoutes(controller: ReturnType<typeof createChannelsController>) {
  return new Hono<WorkspaceEnv>()
    .post('/channels', validateJson(channelBody, 'Use a valid channel name and a description of up to 200 characters'), controller.create)
    .delete('/channels/:channelId', controller.remove)
    .patch('/channels/:channelId', validateJson(channelChanges, 'Enter a valid name or a description of up to 200 characters'), controller.update)
}
