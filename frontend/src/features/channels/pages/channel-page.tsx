import { useOutletContext, useParams } from 'react-router'
import { NotFoundPage } from '@/pages/not-found-page'
import type { Channel } from '@/types/contract'
import { ChannelView } from '../components/channel-view'

export type ChannelOutletContext = { workspaceKey: string; channels: Channel[] }

export function ChannelPage() {
  const { channelId, messageId } = useParams()
  const { workspaceKey, channels } = useOutletContext<ChannelOutletContext>()
  const channel = channels.find((item) => item.id === channelId)
  if (!channel) return <NotFoundPage title="Channel not found" />
  return <ChannelView key={channel.id} workspaceKey={workspaceKey} channel={channel} messageId={messageId} />
}
