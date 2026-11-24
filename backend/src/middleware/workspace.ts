import { createMiddleware } from 'hono/factory'
import { workspaceKey } from '../modules/workspaces/workspaces.schemas.js'
import type { WorkspacesService } from '../modules/workspaces/workspaces.service.js'

export type WorkspaceEnv = { Variables: { workspaceId: string } }

export function resolveWorkspace(workspaces: WorkspacesService) {
  return createMiddleware<WorkspaceEnv>(async (context, next) => {
    context.set('workspaceId', workspaces.resolveId(workspaceKey.parse(context.req.param('key'))))
    await next()
  })
}
