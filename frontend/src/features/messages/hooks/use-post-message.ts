import { useMutation, useQueryClient } from '@tanstack/react-query'
import { notificationsKey } from '@/features/notifications'
import type { Message } from '@/types/contract'
import { postMessage } from '../api/messages.api'
import { messagesKeys } from './use-messages'

export function usePostMessage(key: string, channelId: string, parentId?: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ body, fileIds }: { body: string; fileIds?: string[] }) => postMessage(key, channelId, body, parentId, fileIds),
    onSuccess: async ({ message, agentReply }) => {
      const listKey = messagesKeys.list(key, channelId, parentId)
      await queryClient.cancelQueries({ queryKey: listKey })
      queryClient.setQueryData<{ messages: Message[] }>(listKey, (current) => {
        if (!current) return current
        const newMessages = agentReply ? [message, agentReply] : [message]
        return { messages: [...current.messages, ...newMessages.filter((item) =>
          !current.messages.some((existing) => existing.id === item.id))] }
      })
      if (agentReply?.status === 'pending') {
        void queryClient.invalidateQueries({ queryKey: messagesKeys.list(key, channelId), exact: true })
      } else {
        void queryClient.invalidateQueries({ queryKey: messagesKeys.channel(key, channelId) })
      }
      if (agentReply) void queryClient.invalidateQueries({ queryKey: notificationsKey(key) })
    },
  })
}
