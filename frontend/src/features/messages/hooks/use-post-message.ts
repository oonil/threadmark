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
    onSuccess: async ({ message, agentReply }) => {
      const listKey = messagesKeys.list(key, channelId, parentId)
      const openThread = parentId === undefined && agentReply !== null
      await queryClient.cancelQueries({ queryKey: listKey })
      queryClient.setQueryData<{ messages: Message[] }>(listKey, (current) => {
        if (!current) return current
        const newMessages = agentReply && !openThread ? [message, agentReply] : [message]
        return { messages: [...current.messages, ...newMessages.filter((item) =>
          !current.messages.some((existing) => existing.id === item.id))] }
      })
      if (openThread && agentReply) {
        queryClient.setQueryData(messagesKeys.list(key, channelId, message.id), { messages: [agentReply] })
        void navigate(threadPath(key, channelId, message.id))
      }
      if (agentReply?.status === 'pending') {
        void queryClient.invalidateQueries({ queryKey: messagesKeys.list(key, channelId), exact: true })
      } else {
        void queryClient.invalidateQueries({ queryKey: messagesKeys.channel(key, channelId) })
      }
      if (agentReply) void queryClient.invalidateQueries({ queryKey: notificationsKey(key) })
    },
  })
}
