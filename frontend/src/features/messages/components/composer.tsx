import type { AgentInfo } from '@/types/contract'
import { usePostMessage } from '../hooks/use-post-message'
import { ComposerField } from './composer-field'

export function Composer({ workspaceKey, channelId, channelName, parentId, agents }: {
  workspaceKey: string
  channelId: string
  channelName?: string
  parentId?: string
  agents?: AgentInfo[]
}) {
  const submitMessage = usePostMessage(workspaceKey, channelId, parentId)

  return <ComposerField channelName={channelName} reply={Boolean(parentId)} agents={agents}
    pending={submitMessage.isPending} error={submitMessage.error?.message}
    onSend={(body, clear) => submitMessage.mutate(body, { onSuccess: clear })} />
}
