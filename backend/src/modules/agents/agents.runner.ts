export type AgentContext = {
  root: string
  recent: string[]
  request: string
}

export type AgentRunner = (input: {
  spriteName: string
  agent: string
  basePrompt: string
  mode: string
  context: AgentContext
}, signal?: AbortSignal) => Promise<string>
