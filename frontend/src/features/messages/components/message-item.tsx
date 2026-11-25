import { Copy, Ellipsis, MessageSquare, Trash2, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { IconTooltip } from '@/components/layout/icon-tooltip'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { AgentMessage } from '@/features/agents'
import { cn } from '@/lib/utils'
import type { AgentInfo, Message } from '@/types/contract'
import { fullDateFormat, messageTime } from '../lib/message-time'
import { AttachmentList } from './attachment-list'
import { DeleteMessageDialog } from './delete-message-dialog'
import { MessageBody } from './message-body'

export function MessageItem({ message, threadLink, group = false, agents = [], workspaceKey, onDeleted }: {
  message: Message
  threadLink?: string
  group?: boolean
  agents?: AgentInfo[]
  workspaceKey?: string
  onDeleted?: (message: Message) => void
}) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')
  const date = new Date(message.createdAt)
  const time = messageTime(date)

  const deletion = workspaceKey && confirmDelete && <DeleteMessageDialog
    workspaceKey={workspaceKey} message={message} onClose={() => setConfirmDelete(false)} onDeleted={onDeleted} />
  const deleteButton = workspaceKey && <IconTooltip label="Delete message"><Button type="button" variant="ghost" size="icon-sm" aria-label="Delete message"
    className="size-8 hover:text-destructive max-md:size-11" onClick={() => setConfirmDelete(true)}>
    <Trash2 aria-hidden className="size-4" />
  </Button></IconTooltip>

  if (message.author.startsWith('agent:')) {
    const name = message.author.slice(6)
    return <div className="group/message flex items-start">
      <div className="min-w-0 flex-1">
        <AgentMessage name={agents.find((agent) => agent.name === name)?.displayName ?? name}
          time={time} state={message.status} body={message.body} runStatus={message.runStatus} meta={message.meta} />
        <div className="pl-2"><AttachmentList message={message} workspaceKey={workspaceKey} /></div>
      </div>
      {deleteButton && <div className="shrink-0 text-muted-foreground md:opacity-0 md:group-hover/message:opacity-100 md:group-focus-within/message:opacity-100">
        {deleteButton}
      </div>}
      {deletion}
    </div>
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
    <article className={cn('group/message relative flex gap-2 rounded-md px-1 hover:bg-muted focus-within:bg-muted md:gap-3 md:px-2', group ? 'py-0.5' : 'py-1 md:py-1.5',
      threadLink && workspaceKey ? 'md:pr-28' : threadLink || workspaceKey ? 'md:pr-20' : 'md:pr-12')}>
      <div className="w-7 shrink-0 md:w-9">
        {group ? <time dateTime={message.createdAt} title={fullDateFormat.format(date)} className="block pt-1 text-center text-[0.6rem] text-muted-foreground opacity-0 group-hover/message:opacity-100 group-focus-within/message:opacity-100">{time}</time> : (
          <Avatar aria-hidden className="size-7 rounded-md after:rounded-md md:size-9">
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
        {message.body && <MessageBody body={message.body} agents={agents} />}
        <AttachmentList message={message} workspaceKey={workspaceKey} />
        {threadLink && message.replyCount > 0 && <Link to={threadLink} aria-label={countLabel} title="View thread"
          className="mt-0.5 inline-flex min-h-7 items-center gap-1.5 rounded-md px-1 text-sm font-medium text-link hover:bg-accent max-md:min-h-11">
          <span className="grid size-5 place-items-center rounded-full bg-accent text-accent-foreground"><UserRound aria-hidden className="size-3" /></span>
          {countLabel}
        </Link>}
        <div className="absolute top-0.5 right-2 hidden items-center gap-1 rounded-md border bg-background text-muted-foreground opacity-0 group-hover/message:opacity-100 group-focus-within/message:opacity-100 md:flex">
          {threadLink && <IconTooltip label="Reply in thread"><Link to={threadLink} aria-label="Reply in thread"
            className="grid size-8 place-items-center rounded-md hover:bg-accent hover:text-accent-foreground">
            <MessageSquare aria-hidden className="size-4" />
          </Link></IconTooltip>}
          <IconTooltip label="Copy text"><Button type="button" variant="ghost" size="icon-sm" aria-label="Copy text"
            className="size-8" onClick={() => void copyText()}><Copy aria-hidden className="size-4" /></Button></IconTooltip>
          {deleteButton}
        </div>
        <span role="status" className="sr-only">{copyStatus}</span>
      </div>
      <div className="-my-1 -mr-1 shrink-0 md:hidden">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="Message actions" className="size-11 text-muted-foreground" />}>
            <Ellipsis aria-hidden className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            {threadLink && <DropdownMenuItem className="min-h-11" render={<Link to={threadLink} />}>
              <MessageSquare aria-hidden />Reply in thread
            </DropdownMenuItem>}
            <DropdownMenuItem className="min-h-11" onClick={() => void copyText()}>
              <Copy aria-hidden />Copy text
            </DropdownMenuItem>
            {workspaceKey && <DropdownMenuItem variant="destructive" className="min-h-11" onClick={() => setConfirmDelete(true)}>
              <Trash2 aria-hidden />Delete message
            </DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {deletion}
    </article>
  )
}
