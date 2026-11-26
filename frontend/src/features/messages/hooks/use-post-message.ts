import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { threadPath } from '@/app/paths'
import { notificationsKey } from '@/features/notifications'
import type { Message } from '@/types/contract'
import { postMessage } from '../api/messages.api'
import { messagesKeys } from './use-messages'

export function usePostMessage(key: string, channelId: string, parentId?: string) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ body, fileIds }: { body: string; fileIds?: string[] }) => postMessage(key, channelId, body, parentId, fileIds),
    onSuccess: async ({ message, agentReplies }) => {
      const listKey = messagesKeys.list(key, channelId, parentId)
      const openThread = parentId === undefined && agentReplies.length > 0
      await queryClient.cancelQueries({ queryKey: listKey })
      queryClient.setQueryData<{ messages: Message[] }>(listKey, (current) => {
        if (!current) return current
        const newMessages = openThread ? [message] : [message, ...agentReplies]
        return { messages: [...current.messages, ...newMessages.filter((item) =>
          !current.messages.some((existing) => existing.id === item.id))] }
      })
      if (openThread) {
        queryClient.setQueryData(messagesKeys.list(key, channelId, message.id), { messages: agentReplies })
        void navigate(threadPath(key, channelId, message.id))
      }
      if (agentReplies.some(({ status }) => status === 'pending')) {
        void queryClient.invalidateQueries({ queryKey: messagesKeys.list(key, channelId), exact: true })
      } else {
        void queryClient.invalidateQueries({ queryKey: messagesKeys.channel(key, channelId) })
      }
      if (agentReplies.length) void queryClient.invalidateQueries({ queryKey: notificationsKey(key) })
    },
  })
}
