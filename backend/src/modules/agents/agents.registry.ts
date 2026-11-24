import type { AgentInfo } from '../../shared/types.js'

const registry = [{
  name: 'reader',
  description: 'Summarize a note or a saved link',
  instructions: 'Summarize the supplied thread context and links.',
  enabled: false,
}]

export function listAgents(): AgentInfo[] {
  return registry.filter((agent) => agent.enabled).map(({ name, description }) => ({ name, description }))
}
