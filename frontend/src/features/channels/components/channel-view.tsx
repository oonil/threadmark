import { brand } from '@/app/brand'
import { Hash, Link2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { channelPath, threadPath, workspacePath } from '@/app/paths'
import { IconTooltip } from '@/components/layout/icon-tooltip'
import { ErrorState } from '@/components/layout/error-state'
import { LoadingState } from '@/components/layout/loading-state'
import { Composer, MessageList, ThreadPanel, useMessages } from '@/features/messages'
import { cn } from '@/lib/utils'
import type { AgentInfo, Channel } from '@/types/contract'
import { EditChannelDialog } from './edit-channel-dialog'

export function ChannelView({ workspaceKey, channel, messageId, agents, filesEnabled, onUpdated, onDeleted }: {
  workspaceKey: string
  channel: Channel
  messageId?: string
  agents: AgentInfo[]
  filesEnabled?: boolean
  onDeleted: () => void
  onUpdated: (channel: Channel) => void
}) {
  const navigate = useNavigate()
  const query = useMessages(workspaceKey, channel.id)
  const list = query.data?.messages
  const root = list?.find((item) => item.id === messageId)
  const focusThread = list !== undefined && messageId !== undefined

  return (
    <div className="flex min-h-0 min-w-0 flex-1">
      <title>{`${focusThread ? "Thread · " : ""}#${channel.name} · ${brand}`}</title>
      <main className={cn('min-w-0 flex-1 flex-col', focusThread ? 'hidden md:flex' : 'flex')}>
        <header className="flex min-h-15 shrink-0 items-center justify-between gap-2 px-3 py-2 sm:px-5">
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-2">
              <Hash aria-hidden className="size-5 shrink-0 text-muted-foreground" />
              <h1 className="truncate text-lg font-semibold">{channel.name}</h1>
            </div>
            {channel.description && <p className="pl-7 text-sm text-muted-foreground wrap-anywhere">{channel.description}</p>}
          </div>
          <div className="flex shrink-0 items-center">
            {channel.name !== 'unsorted' && <EditChannelDialog workspaceKey={workspaceKey} channel={channel} onUpdated={onUpdated} onDeleted={onDeleted} />}
            <IconTooltip label="Share workspace"><Link className="grid size-11 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground md:size-8"
              aria-label="Share workspace" to={`${workspacePath(workspaceKey)}/share`}>
              <Link2 aria-hidden className="size-4" />
            </Link></IconTooltip>
          </div>
        </header>
        {query.isPending && <LoadingState className="p-6">Loading messages…</LoadingState>}
        {query.isError && <ErrorState className="p-6" onRetry={() => void query.refetch()} retrying={query.isFetching}>
          Couldn’t load messages.
        </ErrorState>}
        {list && <>
          <MessageList workspaceKey={workspaceKey} onDeleted={(message) => {
            if (message.id === messageId) void navigate(channelPath(workspaceKey, channel.id), { replace: true })
          }} messages={list} empty={`This is the start of #${channel.name}.`}
            hint={agents.length ? `Paste a link or write a note. Mention @${agents[0].name} to ask about a saved link or note.` : 'Paste a link or write a note.'}
            agents={agents} getThreadLink={(message) => threadPath(workspaceKey, channel.id, message.id)} />
          <Composer workspaceKey={workspaceKey} channelId={channel.id} channelName={channel.name}
            agents={agents} filesEnabled={filesEnabled} />
        </>}
      </main>
      {focusThread && <ThreadPanel workspaceKey={workspaceKey} root={root} closePath={channelPath(workspaceKey, channel.id)}
        channelName={channel.name} agents={agents} filesEnabled={filesEnabled} />}
    </div>
  )
}
