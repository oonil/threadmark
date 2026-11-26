import { Hono } from 'hono'
import { z } from 'zod'
import type { WorkspaceEnv } from '../../middleware/workspace.js'
import { validateJson } from '../../shared/validate.js'
import { agentSettingsSchema } from './agent-settings.js'
import type { AgentLibraryService } from './agent-library.service.js'

const newAgent = z.object({
  name: z.string().trim().min(1).max(40).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  displayName: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(200),
  basePrompt: z.string().trim().min(1).max(2000),
  settings: agentSettingsSchema.optional(),
})

export function createAgentLibraryRoutes(library: AgentLibraryService) {
  return new Hono<WorkspaceEnv>()
    .get('/agents/:name/prompt', (context) => {
      context.header('Cache-Control', 'no-store')
      return context.json(library.prompt(context.get('workspaceId'), context.req.param('name')))
    })
    .post('/agents', validateJson(newAgent, 'Check the agent name, instructions, and advanced settings'), (context) =>
      context.json(library.create(context.get('workspaceId'), context.req.valid('json')), 201))
    .get('/agents-library', (context) => context.json({ agents: library.templates(context.get('workspaceId')) }))
    .post('/agents-library/:name/install', (context) => {
      const { agent, created } = library.install(context.get('workspaceId'), context.req.param('name'))
      return context.json(agent, created ? 201 : 200)
    })
}
