import { Hono } from 'hono'
import type { WorkspaceEnv } from '../../middleware/workspace.js'
import type { AgentLibraryService } from './agent-library.service.js'

export function createAgentLibraryRoutes(library: AgentLibraryService) {
  return new Hono<WorkspaceEnv>()
    .get('/agents-library', (context) => context.json({ agents: library.templates(context.get('workspaceId')) }))
    .post('/agents-library/:name/install', (context) => {
      const { agent, created } = library.install(context.get('workspaceId'), context.req.param('name'))
      return context.json(agent, created ? 201 : 200)
    })
}
