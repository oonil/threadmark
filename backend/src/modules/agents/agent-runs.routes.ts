import { Hono } from 'hono'
import type { WorkspaceEnv } from '../../middleware/workspace.js'
import type { AgentRunsService } from './agent-runs.service.js'

export function createAgentRunsRoutes(runs: AgentRunsService) {
  return new Hono<WorkspaceEnv>().get('/notifications', (context) =>
    context.json({ runs: runs.notifications(context.get('workspaceId')) }),
  )
}
