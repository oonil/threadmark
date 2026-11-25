import { useMutation } from '@tanstack/react-query'
import type { Channel, ChannelInput } from '@/types/contract'
import { createChannel, deleteChannel, updateChannel } from '../api/channels.api'

export function useCreateChannel(key: string, onCreated: (channel: Channel) => void) {
  return useMutation({
    mutationFn: (channel: ChannelInput) => createChannel(key, channel),
    onSuccess: onCreated,
  })
}

export function useUpdateChannel(key: string, channelId: string, onUpdated: (channel: Channel) => void) {
  return useMutation({
    mutationFn: (changes: Partial<ChannelInput>) => updateChannel(key, channelId, changes),
    onSuccess: onUpdated,
  })
}

export function useDeleteChannel(key: string, channelId: string, onDeleted: () => void) {
  return useMutation({
    mutationFn: () => deleteChannel(key, channelId),
    onSuccess: onDeleted,
  })
}
