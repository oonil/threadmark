import type Database from 'better-sqlite3'
import { Hono } from 'hono'
import { resolveWorkspace, type WorkspaceEnv } from './middleware/workspace.js'
import { listAgents } from './modules/agents/agents.registry.js'
import { createChannelsController } from './modules/channels/channels.controller.js'
import { createChannelsRepository } from './modules/channels/channels.repository.js'
import { createChannelsRoutes } from './modules/channels/channels.routes.js'
import { createChannelsService } from './modules/channels/channels.service.js'
import { healthRoutes } from './modules/health/health.routes.js'
import { createMessagesController } from './modules/messages/messages.controller.js'
import { createMessagesRepository } from './modules/messages/messages.repository.js'
import { createMessagesRoutes } from './modules/messages/messages.routes.js'
import { createMessagesService } from './modules/messages/messages.service.js'
import { createWorkspacesController } from './modules/workspaces/workspaces.controller.js'
import { createWorkspacesRepository } from './modules/workspaces/workspaces.repository.js'
import { createWorkspacesRoutes, getWorkspaceRoutes } from './modules/workspaces/workspaces.routes.js'
import { createWorkspacesService } from './modules/workspaces/workspaces.service.js'
import { handleError, notFound } from './shared/error-handler.js'

export function createApp(database: Database.Database) {
  const channels = createChannelsService(createChannelsRepository(database))
  const workspaces = createWorkspacesService(createWorkspacesRepository(database), channels)
  const messages = createMessagesService(createMessagesRepository(database))
  const workspaceController = createWorkspacesController(workspaces, channels, listAgents)

  const workspace = new Hono<WorkspaceEnv>()
    .use('*', resolveWorkspace(workspaces))
    .route('/', getWorkspaceRoutes(workspaceController))
    .route('/', createChannelsRoutes(createChannelsController(channels)))
    .route('/', createMessagesRoutes(createMessagesController(messages), channels))

  return new Hono()
    .onError(handleError)
    .notFound(notFound)
    .route('/api', healthRoutes)
    .route('/api', createWorkspacesRoutes(workspaceController))
    .route('/api/w/:key', workspace)
}
