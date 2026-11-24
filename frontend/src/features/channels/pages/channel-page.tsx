import { useOutletContext, useParams } from 'react-router'
import { NotFoundPage } from '@/pages/not-found-page'
import type { MentionRequest } from '@/features/messages'
import type { AgentInfo, Channel } from '@/types/contract'
import { ChannelView } from '../components/channel-view'

export type ChannelOutletContext = {
  workspaceKey: string
  channels: Channel[]
  agents: AgentInfo[]
  mention?: MentionRequest
  onChannelUpdated: (channel: Channel) => void
}

export function ChannelPage() {
  const { channelId, messageId } = useParams()
  const { workspaceKey, channels, agents, mention, onChannelUpdated } = useOutletContext<ChannelOutletContext>()
  const channel = channels.find((item) => item.id === channelId)
  if (!channel) return <NotFoundPage title="Channel not found" />
  return <ChannelView key={channel.id} workspaceKey={workspaceKey} channel={channel} messageId={messageId}
    agents={agents} mention={mention} onUpdated={onChannelUpdated} />
}
