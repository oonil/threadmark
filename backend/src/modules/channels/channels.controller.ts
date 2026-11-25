import type { Context } from 'hono'
import type { z } from 'zod'
import type { WorkspaceEnv } from '../../middleware/workspace.js'
import type { channelBody, channelChanges } from './channels.schemas.js'
import type { ChannelsService } from './channels.service.js'

type CreateChannelInput = { out: { json: z.output<typeof channelBody> } }
type UpdateChannelInput = { out: { json: z.output<typeof channelChanges> } }

export function createChannelsController(channels: ChannelsService) {
  return {
    create(context: Context<WorkspaceEnv, '/channels', CreateChannelInput>) {
      const { name, description } = context.req.valid('json')
      return context.json(channels.create(context.get('workspaceId'), name, description), 201)
    },
    remove(context: Context<WorkspaceEnv, '/channels/:channelId'>) {
      channels.remove(context.get('workspaceId'), context.req.param('channelId'))
      return context.body(null, 204)
    },
    update(context: Context<WorkspaceEnv, '/channels/:channelId', UpdateChannelInput>) {
      return context.json(channels.update(
        context.get('workspaceId'), context.req.param('channelId'), context.req.valid('json'),
      ))
    },
  }
}
