import { ErrorState } from '@/components/layout/error-state'
import { LoadingState } from '@/components/layout/loading-state'
import type { AgentInfo, Message } from '@/types/contract'
import { useMessages } from '../hooks/use-messages'
import { Composer } from './composer'
import { MessageItem } from './message-item'
import { MessageList } from './message-list'

export function ThreadContent({ workspaceKey, root, agents, filesEnabled, onRootDeleted }: {
  workspaceKey: string
  root: Message
  agents: AgentInfo[]
  filesEnabled?: boolean
  onRootDeleted: () => void
}) {
  const replies = useMessages(workspaceKey, root.channelId, root.id)

  return (
    <>
      <div className="max-h-56 shrink-0 overflow-auto px-3 py-1">
        <MessageItem message={root} agents={agents} workspaceKey={workspaceKey} onDeleted={onRootDeleted} />
      </div>
      {replies.isPending && <LoadingState className="p-4">Loading replies…</LoadingState>}
      {replies.isError && <ErrorState className="p-4" onRetry={() => void replies.refetch()} retrying={replies.isFetching}>
        Couldn’t load replies.
      </ErrorState>}
      {replies.data && <>
        <MessageList workspaceKey={workspaceKey} messages={replies.data.messages} agents={agents}
          threadReplyCount={replies.data.messages.length} empty="No replies yet." />
        <Composer workspaceKey={workspaceKey} channelId={root.channelId} parentId={root.id} agents={agents} filesEnabled={filesEnabled} />
      </>}
    </>
  )
}
