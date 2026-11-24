import { useQuery } from '@tanstack/react-query'
import { getMessages } from '../api/messages.api'

export const messagesKeys = {
  channel: (key: string, channelId: string) => ['messages', key, channelId] as const,
  list: (key: string, channelId: string, parentId?: string) =>
    [...messagesKeys.channel(key, channelId), parentId ?? null] as const,
}

export function useMessages(key: string, channelId: string, parentId?: string) {
  return useQuery({
    queryKey: messagesKeys.list(key, channelId, parentId),
    queryFn: () => getMessages(key, channelId, parentId),
  })
}
