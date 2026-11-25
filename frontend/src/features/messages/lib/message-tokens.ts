import type { AgentInfo } from '@/types/contract'

const tokenPattern = /(https?:\/\/[^\s<>"']+|(?<![\p{L}\p{N}_@.-])@[\p{L}\p{N}_-]+)/giu

export function splitMessageTokens(body: string) {
  return body.split(tokenPattern)
}

export function isAgentMention(token: string, agents: AgentInfo[]) {
  return token.startsWith('@') && agents.some(({ name }) => name.toLowerCase() === token.slice(1).toLowerCase())
}

export function installedMentionCount(body: string, agents: AgentInfo[]) {
  const text = body.replace(/https?:\/\/[^\s<>"']+/gi, ' ')
  const names = [...text.matchAll(/(?<![\p{L}\p{N}_@.-])@([a-z0-9-]+)(?![\p{L}\p{N}_-])/giu)]
    .map(([token]) => token.toLowerCase())
    .filter(token => isAgentMention(token, agents))
  return new Set(names).size
}
