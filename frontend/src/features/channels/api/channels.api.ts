import { workspacePath } from '@/app/paths'
import { json, request } from '@/lib/http'
import type { Channel, ChannelInput } from '@/types/contract'

export const createChannel = (key: string, channel: ChannelInput) =>
  request<Channel>(`${workspacePath(key)}/channels`, json(channel))

export const updateChannel = (key: string, channelId: string, changes: Partial<ChannelInput>) =>
  request<Channel>(`${workspacePath(key)}/channels/${encodeURIComponent(channelId)}`, json(changes, 'PATCH'))

export const deleteChannel = (key: string, channelId: string) =>
  request<void>(`${workspacePath(key)}/channels/${encodeURIComponent(channelId)}`, { method: 'DELETE' })
