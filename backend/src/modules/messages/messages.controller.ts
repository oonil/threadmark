import type { Context } from 'hono'
import type { z } from 'zod'
import { getConnInfo } from '@hono/node-server/conninfo'
import type { WorkspaceEnv } from '../../middleware/workspace.js'
import type { messageBody } from './messages.schemas.js'
import type { MessagesService } from './messages.service.js'
import type { AgentRunsService } from '../agents/agent-runs.service.js'

type MessagesContext = Context<WorkspaceEnv, '/channels/:channelId/messages'>
type CreateMessageInput = { out: { json: z.output<typeof messageBody> } }

function socketAddress(context: MessagesContext) {
  try {
    return getConnInfo(context).remote.address
  } catch {
    return undefined
  }
}

export function createMessagesController(messages: MessagesService, runs: AgentRunsService, trustFlyProxy: boolean) {
  return {
    remove(context: Context<WorkspaceEnv, '/channels/:channelId/messages/:messageId'>) {
      messages.remove(context.req.param('channelId'), context.req.param('messageId'))
      return context.body(null, 204)
    },
    list(context: MessagesContext) {
      const parentId = context.req.query('parentId') ?? null
      return context.json({ messages: messages.list(context.req.param('channelId'), parentId) })
    },
    create(context: Context<WorkspaceEnv, '/channels/:channelId/messages', CreateMessageInput>) {
      const { body, parentId, fileIds } = context.req.valid('json')
      const flyAddress = trustFlyProxy ? context.req.header('Fly-Client-IP') : undefined
      return context.json(runs.post(
        context.get('workspaceId'), context.req.param('channelId'), parentId ?? null, body,
        flyAddress || socketAddress(context) || 'local', fileIds,
      ), 201)
    },
  }
}
