import { Hono } from 'hono'
import type { WorkspaceEnv } from '../../middleware/workspace.js'
import type { createWorkspacesController } from './workspaces.controller.js'

type Controller = ReturnType<typeof createWorkspacesController>

export function createWorkspacesRoutes(controller: Controller) {
  return new Hono().post('/workspaces', controller.create)
}

export function getWorkspaceRoutes(controller: Controller) {
  return new Hono<WorkspaceEnv>().get('/', controller.get)
}
