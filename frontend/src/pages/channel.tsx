import { useQuery } from '@tanstack/react-query'
import { Hash, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, useOutletContext, useParams } from 'react-router'
import { Composer } from '@/components/composer'
import { MessageItem } from '@/components/message-item'
import { Button } from '@/components/ui/button'
import { messagesQuery } from '@/hooks/workspace-queries'
import { channelPath, threadPath } from '@/lib/paths'
import type { Channel, Message } from '@/lib/types'
import { Placeholder } from './placeholder'
import type { WorkspaceContext } from './workspace-layout'

export function ChannelPage() {
  const { channelId, messageId } = useParams()
  const { workspaceKey, channels } = useOutletContext<WorkspaceContext>()
  const channel = channels.find((item) => item.id === channelId)
  if (!channel) return <Placeholder title="Channel not found" />
  return <ChannelView key={channel.id} workspaceKey={workspaceKey} channel={channel} messageId={messageId} />
}

function ChannelView({ workspaceKey, channel, messageId }: {
  workspaceKey: string
  channel: Channel
  messageId?: string
}) {
  const query = useQuery(messagesQuery(workspaceKey, channel.id))
  const list = query.data?.messages
  const root = list?.find((item) => item.id === messageId)
  const focusThread = list !== undefined && messageId !== undefined

  return (
    <div className="flex min-h-0 min-w-0 flex-1">
      <main className={`${focusThread ? 'hidden md:flex' : 'flex'} min-w-0 flex-1 flex-col`}>
        <header className="flex min-h-14 shrink-0 items-center gap-2 border-b px-4 sm:px-6">
          <Hash aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <h1 className="truncate font-semibold">{channel.name}</h1>
        </header>
        {query.isPending && <p className="p-6" role="status">Loading messages…</p>}
        {query.isError && <div className="space-y-3 p-6">
          <p role="alert">Could not load messages. {query.error.message}</p>
          <Button onClick={() => void query.refetch()} disabled={query.isFetching}>Try again</Button>
        </div>}
        {list && <>
          <MessageList messages={list} empty="No messages yet. Save a note or paste a link."
            getThreadLink={(message) => threadPath(workspaceKey, channel.id, message.id)} />
          <Composer workspaceKey={workspaceKey} channelId={channel.id} />
        </>}
      </main>
      {focusThread && <aside aria-label="Thread" className="flex min-w-0 flex-1 flex-col border-l bg-background md:max-w-[48%] lg:max-w-md">
        <header className="flex min-h-14 shrink-0 items-center justify-between border-b px-4 sm:px-6">
          <h2 className="font-semibold">Thread</h2>
          <Link aria-label="Close thread" className="rounded p-2 hover:bg-muted" to={channelPath(workspaceKey, channel.id)}>
            <X aria-hidden className="size-4" />
          </Link>
        </header>
        {root ? <Thread key={root.id} workspaceKey={workspaceKey} root={root} /> :
          <p className="p-6" role="alert">Thread not found.</p>}
      </aside>}
    </div>
  )
}

function Thread({ workspaceKey, root }: { workspaceKey: string; root: Message }) {
  const replies = useQuery(messagesQuery(workspaceKey, root.channelId, root.id))

  return (
    <>
      <div className="max-h-56 shrink-0 overflow-auto border-b bg-muted/30 p-4">
        <MessageItem message={root} />
      </div>
      {replies.isPending && <p className="p-4" role="status">Loading replies…</p>}
      {replies.isError && <div className="space-y-3 p-4">
        <p role="alert">Could not load replies. {replies.error.message}</p>
        <Button onClick={() => void replies.refetch()} disabled={replies.isFetching}>Try again</Button>
      </div>}
      {replies.data && <>
        <MessageList messages={replies.data.messages} empty="No replies yet." />
        <Composer workspaceKey={workspaceKey} channelId={root.channelId} parentId={root.id} />
      </>}
    </>
  )
}

function MessageList({ messages, empty, getThreadLink }: {
  messages: Message[]
  empty: string
  getThreadLink?: (message: Message) => string
}) {
  const viewport = useRef<HTMLDivElement>(null)
  const lastMessage = messages.at(-1)?.id
  useEffect(() => {
    const element = viewport.current
    if (element) element.scrollTop = element.scrollHeight
  }, [lastMessage])

  return (
    <div ref={viewport} className="min-h-0 flex-1 overflow-auto p-4 sm:p-6">
      {messages.length === 0
        ? <p className="text-sm text-muted-foreground">{empty}</p>
        : <ol className="space-y-5">
            {messages.map((message) => <li key={message.id}>
              <MessageItem message={message} threadLink={getThreadLink?.(message)} />
            </li>)}
          </ol>}
    </div>
  )
}
