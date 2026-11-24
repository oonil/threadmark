import { queryOptions } from '@tanstack/react-query'
import { getMessages, getWorkspace } from '@/lib/api'

export const workspaceQuery = (key: string) => queryOptions({
  queryKey: ['workspace', key],
  queryFn: () => getWorkspace(key),
})

export const messagesQuery = (key: string, channelId: string, parentId?: string) => queryOptions({
  queryKey: ['messages', key, channelId, parentId ?? null],
  queryFn: () => getMessages(key, channelId, parentId),
})
