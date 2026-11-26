import type { AgentInfo } from '@/types/contract'

const tokenPattern = /(https?:\/\/[^\s<>"']+|(?<![\p{L}\p{N}_@.-])@[\p{L}\p{N}_-]+)/giu

export function splitMessageTokens(body: string) {
  return body.split(tokenPattern)
}

export function isAgentMention(token: string, agents: AgentInfo[]) {
  return token.startsWith('@') && agents.some(({ name }) => name.toLowerCase() === token.slice(1).toLowerCase())
}
