import { workspacePath } from '@/app/paths'
import { json, request } from '@/lib/http'
import type { Message } from '@/types/contract'

const messagesPath = (key: string, id: string) => `${workspacePath(key)}/channels/${encodeURIComponent(id)}/messages`

export const getMessages = (key: string, channelId: string, parentId?: string) =>
  request<{ messages: Message[] }>(
    messagesPath(key, channelId) + (parentId ? `?parentId=${encodeURIComponent(parentId)}` : ''),
  )

export const postMessage = (key: string, channelId: string, body: string, parentId?: string, fileIds?: string[]) =>
  request<{ message: Message; agentReply: Message | null; agentReplies: Message[] }>(messagesPath(key, channelId), json({ body, parentId, fileIds }))

export const deleteMessage = (key: string, channelId: string, messageId: string) =>
  request<void>(`${messagesPath(key, channelId)}/${encodeURIComponent(messageId)}`, { method: 'DELETE' })
