import { workspacePath } from '@/app/paths'
import { json, request } from '@/lib/http'
import type { Channel } from '@/types/contract'

export const createChannel = (key: string, name: string) =>
  request<Channel>(`${workspacePath(key)}/channels`, json({ name }))
