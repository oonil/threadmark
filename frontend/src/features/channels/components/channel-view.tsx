import { Hash } from 'lucide-react'
import { channelPath, threadPath } from '@/app/paths'
import { ErrorState } from '@/components/layout/error-state'
import { LoadingState } from '@/components/layout/loading-state'
import { Composer, MessageList, ThreadPanel, useMessages } from '@/features/messages'
import { cn } from '@/lib/utils'
import type { Channel } from '@/types/contract'

export function ChannelView({ workspaceKey, channel, messageId }: {
  workspaceKey: string
  channel: Channel
  messageId?: string
}) {
  const query = useMessages(workspaceKey, channel.id)
  const list = query.data?.messages
  const root = list?.find((item) => item.id === messageId)
  const focusThread = list !== undefined && messageId !== undefined

  return (
    <div className="flex min-h-0 min-w-0 flex-1">
      <main className={cn('min-w-0 flex-1 flex-col', focusThread ? 'hidden md:flex' : 'flex')}>
        <header className="flex min-h-14 shrink-0 items-center gap-2 border-b px-4 sm:px-6">
          <Hash aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <h1 className="truncate font-semibold">{channel.name}</h1>
        </header>
        {query.isPending && <LoadingState className="p-6">Loading messages…</LoadingState>}
        {query.isError && <ErrorState className="p-6" onRetry={() => void query.refetch()} retrying={query.isFetching}>
          Could not load messages. {query.error.message}
        </ErrorState>}
        {list && <>
          <MessageList messages={list} empty="No messages yet. Save a note or paste a link."
            getThreadLink={(message) => threadPath(workspaceKey, channel.id, message.id)} />
          <Composer workspaceKey={workspaceKey} channelId={channel.id} />
        </>}
      </main>
      {focusThread && <ThreadPanel workspaceKey={workspaceKey} root={root} closePath={channelPath(workspaceKey, channel.id)} />}
    </div>
  )
}
