import { ErrorState } from '@/components/layout/error-state'
import { LoadingState } from '@/components/layout/loading-state'
import type { Message } from '@/types/contract'
import { useMessages } from '../hooks/use-messages'
import { Composer } from './composer'
import { MessageItem } from './message-item'
import { MessageList } from './message-list'

export function ThreadContent({ workspaceKey, root }: { workspaceKey: string; root: Message }) {
  const replies = useMessages(workspaceKey, root.channelId, root.id)

  return (
    <>
      <div className="max-h-56 shrink-0 overflow-auto border-b bg-muted/30 p-4">
        <MessageItem message={root} />
      </div>
      {replies.isPending && <LoadingState className="p-4">Loading replies…</LoadingState>}
      {replies.isError && <ErrorState className="p-4" onRetry={() => void replies.refetch()} retrying={replies.isFetching}>
        Could not load replies. {replies.error.message}
      </ErrorState>}
      {replies.data && <>
        <MessageList messages={replies.data.messages} empty="No replies yet." />
        <Composer workspaceKey={workspaceKey} channelId={root.channelId} parentId={root.id} />
      </>}
    </>
  )
}
