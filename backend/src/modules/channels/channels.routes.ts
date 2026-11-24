import { Hono } from 'hono'
import type { WorkspaceEnv } from '../../middleware/workspace.js'
import { validateJson } from '../../shared/validate.js'
import type { createChannelsController } from './channels.controller.js'
import { channelBody } from './channels.schemas.js'

export function createChannelsRoutes(controller: ReturnType<typeof createChannelsController>) {
  return new Hono<WorkspaceEnv>()
    .post('/channels', validateJson(channelBody, 'Invalid channel name'), controller.create)
}
