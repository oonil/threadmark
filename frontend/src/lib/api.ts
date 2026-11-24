import type { Channel, Message, Workspace } from './types'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, init)
  if (!response.ok) {
    const payload = await response.json().catch(() => null)
    throw new ApiError(response.status, payload?.error?.message ?? 'Request failed. Try again.')
  }
  return response.json()
}

function json(body: object): RequestInit {
  return { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
}

const workspacePath = (key: string) => `/w/${encodeURIComponent(key)}`
const messagesPath = (key: string, id: string) => `${workspacePath(key)}/channels/${encodeURIComponent(id)}/messages`

export const getHealth = () => request<{ ok: true }>('/health')
export const createWorkspace = () => request<{ key: string }>('/workspaces', { method: 'POST' })
export const getWorkspace = (key: string) => request<Workspace>(workspacePath(key))
export const createChannel = (key: string, name: string) =>
  request<Channel>(`${workspacePath(key)}/channels`, json({ name }))
export const getMessages = (key: string, channelId: string, parentId?: string) =>
  request<{ messages: Message[] }>(
    messagesPath(key, channelId) + (parentId ? `?parentId=${encodeURIComponent(parentId)}` : ''),
  )
export const postMessage = (key: string, channelId: string, body: string, parentId?: string) =>
  request<{ message: Message; agentReply: Message | null }>(messagesPath(key, channelId), json({ body, parentId }))
