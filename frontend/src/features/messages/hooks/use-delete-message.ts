import { useMutation, useQueryClient } from '@tanstack/react-query'
import { notificationsKey } from '@/features/notifications'
import type { Message } from '@/types/contract'
import { deleteMessage } from '../api/messages.api'
import { messagesKeys } from './use-messages'

export function useDeleteMessage(key: string, message: Message, onDeleted: () => void) {
  const queryClient = useQueryClient()
  const channel = messagesKeys.channel(key, message.channelId)

  return useMutation({
    mutationFn: () => deleteMessage(key, message.channelId, message.id),
    onSuccess: async () => {
      await queryClient.cancelQueries({ queryKey: channel })
      onDeleted()
      const list = messagesKeys.list(key, message.channelId, message.parentId ?? undefined)
      queryClient.setQueryData<{ messages: Message[] }>(list, (current) =>
        current && { messages: current.messages.filter(({ id }) => id !== message.id) })
      void queryClient.invalidateQueries({ queryKey: channel })
      void queryClient.invalidateQueries({ queryKey: notificationsKey(key) })
    },
  })
}
