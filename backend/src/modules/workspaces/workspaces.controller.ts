import type { Context } from 'hono'
import type { WorkspaceEnv } from '../../middleware/workspace.js'
import type { AgentInfo } from '../../shared/types.js'
import type { ChannelsService } from '../channels/channels.service.js'
import type { WorkspacesService } from './workspaces.service.js'

export function createWorkspacesController(
  workspaces: WorkspacesService,
  channels: ChannelsService,
  listAgents: (workspaceId: string) => AgentInfo[],
  filesEnabled = false,
) {
  return {
    create: (context: Context) => context.json(workspaces.create(), 201),
    get: (context: Context<WorkspaceEnv>) =>
      context.json({ channels: channels.list(context.get('workspaceId')), agents: listAgents(context.get('workspaceId')), ...(filesEnabled ? { filesEnabled } : {}) }),
  }
}
