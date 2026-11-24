import { useMutation, useQueryClient } from '@tanstack/react-query'
import { postMessage } from '../api/messages.api'
import { messagesKeys } from './use-messages'

export function usePostMessage(key: string, channelId: string, parentId?: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: string) => postMessage(key, channelId, body, parentId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: messagesKeys.channel(key, channelId) })
    },
  })
}
