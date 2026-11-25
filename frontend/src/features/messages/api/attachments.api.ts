import { workspacePath } from '@/app/paths'
import { json, request } from '@/lib/http'
import type { Attachment } from '@/types/contract'

function filesPath(key: string, channelId: string) {
  return `${workspacePath(key)}/channels/${encodeURIComponent(channelId)}/files`
}

const filePath = (key: string, channelId: string, id: string) =>
  `${filesPath(key, channelId)}/${encodeURIComponent(id)}`

export const downloadAttachmentPath = (key: string, channelId: string, id: string) =>
  `/api${filePath(key, channelId, id)}/download`

export const discardAttachment = (key: string, channelId: string, id: string) =>
  request<void>(filePath(key, channelId, id), { method: 'DELETE' })

export async function uploadAttachment(key: string, channelId: string, file: File) {
  const ticket = await request<{ id: string; uploadUrl: string; headers: Record<string, string>; direct: boolean }>(
    filesPath(key, channelId), json({ filename: file.name, size: file.size }),
  )
  try {
    const response = await fetch(ticket.uploadUrl, {
      method: 'PUT', headers: ticket.headers, body: file, referrerPolicy: 'no-referrer',
    })
    if (!response.ok) throw new Error('Upload failed. Choose the file again to retry.')
    return await request<Attachment>(`${filePath(key, channelId, ticket.id)}/complete`, { method: 'POST' })
  } catch (error) {
    void discardAttachment(key, channelId, ticket.id).catch(() => undefined)
    throw error
  }
}
