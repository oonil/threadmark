import type { Context } from 'hono'
import type { z } from 'zod'
import type { WorkspaceEnv } from '../../middleware/workspace.js'
import type { channelBody } from './channels.schemas.js'
import type { ChannelsService } from './channels.service.js'

type CreateChannelInput = { out: { json: z.output<typeof channelBody> } }

export function createChannelsController(channels: ChannelsService) {
  return {
    create(context: Context<WorkspaceEnv, '/channels', CreateChannelInput>) {
      const { name } = context.req.valid('json')
      return context.json(channels.create(context.get('workspaceId'), name), 201)
    },
  }
}
