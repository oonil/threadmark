import type { AgentInfo } from '../../shared/types.js'

const reader = {
  name: 'reader',
  description: 'Generate a mock summary from a thread inside a Fly Sprite',
}

export function listAgents(ready: boolean): AgentInfo[] {
  return [{ ...reader, available: ready }]
}

export function mentionedAgent(body: string) {
  const text = body.replace(/https?:\/\/[^\s<>"']+/gi, ' ')
  return /(?<![\p{L}\p{N}_@.-])@reader(?![\p{L}\p{N}_-])/iu.test(text) ? reader.name : undefined
}
