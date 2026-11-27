import type Database from 'better-sqlite3'
import { Hono } from 'hono'
import { resolveWorkspace, type WorkspaceEnv } from './middleware/workspace.js'
import { createAgentLibraryRepository } from './modules/agents/agent-library.repository.js'
import { createAgentLibraryRoutes } from './modules/agents/agent-library.routes.js'
import { createAgentLibraryService } from './modules/agents/agent-library.service.js'
import { createAgentRunsRepository } from './modules/agents/agent-runs.repository.js'
import { createAgentRunsRoutes } from './modules/agents/agent-runs.routes.js'
import { createAgentRunsService } from './modules/agents/agent-runs.service.js'
import type { AgentRunner } from './modules/agents/agents.runner.js'
import { createChannelsController } from './modules/channels/channels.controller.js'
import { createChannelsRepository } from './modules/channels/channels.repository.js'
import { createChannelsRoutes } from './modules/channels/channels.routes.js'
import { createChannelsService } from './modules/channels/channels.service.js'
import { createFilesController } from './modules/files/files.controller.js'
import { createFilesRepository } from './modules/files/files.repository.js'
import { createFilesRoutes } from './modules/files/files.routes.js'
import { createFilesService } from './modules/files/files.service.js'
import type { FileStorage } from './modules/files/files.storage.js'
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
import { createAdminRepository } from './modules/admin/admin.repository.js'
import { createAdminService } from './modules/admin/admin.service.js'
import { createAdminController } from './modules/admin/admin.controller.js'
import { createAdminRoutes } from './modules/admin/admin.routes.js'

export function createApp(database: Database.Database, options: {
  storage?: FileStorage
  agentRunner?: AgentRunner
  piModel?: string
  spriteName?: string
  signal?: AbortSignal
  trustFlyProxy?: boolean
  adminResetToken?: string
} = {}) {
  const channels = createChannelsService(createChannelsRepository(database))
  const library = createAgentLibraryService(createAgentLibraryRepository(database), Boolean(options.agentRunner && options.spriteName), options.piModel)
  const workspaces = createWorkspacesService(createWorkspacesRepository(database), channels, library.installDefaults)
  const messages = createMessagesService(createMessagesRepository(database))
  const files = createFilesService(createFilesRepository(database), options.storage, options.signal)
  const runs = createAgentRunsService(createAgentRunsRepository(database), messages, library, files, options.agentRunner, options.signal, options.piModel, options.spriteName)
  const workspaceController = createWorkspacesController(workspaces, channels, library.installed, files.enabled)
  const admin = createAdminService(createAdminRepository(database), files, runs, options.adminResetToken)

  const workspace = new Hono<WorkspaceEnv>()
    .use('*', resolveWorkspace(workspaces))
    .route('/', getWorkspaceRoutes(workspaceController))
    .route('/', createChannelsRoutes(createChannelsController(channels)))
    .route('/', createMessagesRoutes(createMessagesController(messages, runs, options.trustFlyProxy ?? false), channels))
    .route('/', createFilesRoutes(createFilesController(files, options.trustFlyProxy ?? false), channels))
    .route('/', createAgentRunsRoutes(runs))
    .route('/', createAgentLibraryRoutes(library))

  return new Hono()
    .onError(handleError)
    .notFound(notFound)
    .use('/api/*', async (context, next) => {
      if (context.req.path === '/api/health') return next()
      const leave = admin.enterRequest()
      try { await next() } finally { leave() }
    })
    .route('/api', healthRoutes)
    .route('/api', createAdminRoutes(admin, createAdminController(admin)))
    .route('/api', createWorkspacesRoutes(workspaceController))
    .route('/api/w/:key', workspace)
}
