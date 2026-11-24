import type { Context } from 'hono'
import type { z } from 'zod'
import type { WorkspaceEnv } from '../../middleware/workspace.js'
import type { messageBody } from './messages.schemas.js'
import type { MessagesService } from './messages.service.js'

type MessagesContext = Context<WorkspaceEnv, '/channels/:channelId/messages'>
type CreateMessageInput = { out: { json: z.output<typeof messageBody> } }

export function createMessagesController(messages: MessagesService) {
  return {
    list(context: MessagesContext) {
      const parentId = context.req.query('parentId') ?? null
      return context.json({ messages: messages.list(context.req.param('channelId'), parentId) })
    },
    create(context: Context<WorkspaceEnv, '/channels/:channelId/messages', CreateMessageInput>) {
      const { body, parentId } = context.req.valid('json')
      const message = messages.create(context.req.param('channelId'), parentId ?? null, body)
      return context.json({ message, agentReply: null }, 201)
    },
  }
}
