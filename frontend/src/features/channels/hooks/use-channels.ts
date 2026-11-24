import { useMutation } from '@tanstack/react-query'
import type { Channel } from '@/types/contract'
import { createChannel } from '../api/channels.api'

export function useCreateChannel(key: string, onCreated: (channel: Channel) => void) {
  return useMutation({
    mutationFn: (name: string) => createChannel(key, name),
    onSuccess: onCreated,
  })
}
