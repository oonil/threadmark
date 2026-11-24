import { Copy, MessageSquare, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { AgentMessage } from '@/features/agents'
import { cn } from '@/lib/utils'
import type { AgentInfo, Message } from '@/types/contract'
import { fullDateFormat, messageTime } from '../lib/message-time'
import { MessageBody } from './message-body'

export function MessageItem({ message, threadLink, group = false, agents = [] }: {
  message: Message
  threadLink?: string
  group?: boolean
  agents?: AgentInfo[]
}) {
  const [copyStatus, setCopyStatus] = useState('')
  const date = new Date(message.createdAt)
  const time = messageTime(date)

  if (message.author.startsWith('agent:')) {
    const name = message.author.slice(6)
    return <AgentMessage name={name} time={time} state={message.status} body={message.body} />
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(message.body)
      setCopyStatus('Copied.')
    } catch {
      setCopyStatus('Could not copy.')
    }
  }

  const countLabel = `${message.replyCount} ${message.replyCount === 1 ? 'reply' : 'replies'}`

  return (
    <article className={cn('group/message relative flex gap-3 rounded-md px-2 hover:bg-muted focus-within:bg-muted', group ? 'py-0.5' : 'py-2')}>
      <div className="w-9 shrink-0">
        {group ? <time dateTime={message.createdAt} title={fullDateFormat.format(date)} className="block pt-1 text-center text-[0.6rem] text-muted-foreground opacity-0 group-hover/message:opacity-100 group-focus-within/message:opacity-100">{time}</time> : (
          <Avatar aria-hidden className="size-9 rounded-md after:rounded-md">
            <AvatarFallback className="rounded-md bg-secondary font-medium text-secondary-foreground">Y</AvatarFallback>
          </Avatar>
        )}
      </div>
      <div className="min-w-0 flex-1">
        {!group && (
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-sm font-semibold">You</span>
            <time dateTime={message.createdAt} title={fullDateFormat.format(date)} className="text-xs text-muted-foreground">{time}</time>
          </div>
        )}
        <MessageBody body={message.body} agents={agents} />
        {threadLink && message.replyCount > 0 && <Link to={threadLink} aria-label={countLabel} title="View thread"
          className="mt-1.5 inline-flex min-h-8 items-center gap-1.5 rounded-md px-1 text-sm font-medium text-link hover:bg-accent max-md:min-h-11">
          <span className="grid size-5 place-items-center rounded-full bg-accent text-accent-foreground"><UserRound aria-hidden className="size-3" /></span>
          {countLabel}
        </Link>}
        <div className="mt-1 flex items-center gap-1 text-muted-foreground md:absolute md:-top-2 md:right-2 md:mt-0 md:rounded-md md:border md:bg-background md:opacity-0 md:group-hover/message:opacity-100 md:group-focus-within/message:opacity-100">
          {threadLink && <Link to={threadLink} aria-label="Reply in thread" title="Reply in thread"
            className="grid size-11 place-items-center rounded-md hover:bg-accent hover:text-accent-foreground md:size-8">
            <MessageSquare aria-hidden className="size-4" />
          </Link>}
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Copy text" title="Copy text"
            className="size-11 md:size-8" onClick={() => void copyText()}><Copy aria-hidden className="size-4" /></Button>
        </div>
        <span role="status" className="sr-only">{copyStatus}</span>
      </div>
    </article>
  )
}
