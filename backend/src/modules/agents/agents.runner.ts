export type AgentContext = {
  root: string
  recent: string[]
  request: string
}

export type AgentRunner = (input: {
  spriteName: string
  agent: string
  context: AgentContext
}, signal?: AbortSignal) => Promise<string>
