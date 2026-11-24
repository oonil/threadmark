import { MentionChip } from '@/features/agents'
import type { AgentInfo } from '@/types/contract'
import { LinkUnfurl } from './link-unfurl'

const tokenPattern = /(https?:\/\/[^\s<>"']+|(?<![\p{L}\p{N}_@.-])@[\p{L}\p{N}_-]+)/giu

function parseLink(part: string) {
  const address = part.replace(/[.,!?;:]+$/, '')
  try {
    return new URL(address)
  } catch {
    return undefined
  }
}

export function MessageBody({ body, agents }: { body: string; agents: AgentInfo[] }) {
  const tokens = body.split(tokenPattern)
  const firstLink = tokens.filter((part, index) => index % 2 !== 0 && !part.startsWith('@')).map(parseLink).find(Boolean)
  const standaloneLink = Boolean(firstLink && tokens.length === 3 && !tokens[0].trim() && !tokens[2].trim())
  const text = tokens.map((part, index) => {
    if (index % 2 === 0) return part
    if (part.startsWith('@')) {
      const agent = agents.find(({ name }) => name.toLowerCase() === part.slice(1).toLowerCase())
      return agent ? <MentionChip key={index} name={agent.name} /> : part
    }
    const address = part.replace(/[.,!?;:]+$/, '')
    const link = parseLink(part)
    if (!link) return part
    return (
      <span key={index}>
        <a className="text-link hover:underline" href={link.href} target="_blank" rel="noopener noreferrer">{address}</a>
        {part.slice(address.length)}
      </span>
    )
  })

  return (
    <>
      <p className={`wrap-anywhere whitespace-pre-wrap max-md:text-sm ${standaloneLink ? 'hidden md:block' : ''}`}>{text}</p>
      {firstLink && <LinkUnfurl url={firstLink} />}
    </>
  )
}
