import { workspacePath } from '@/app/paths'
import { request } from '@/lib/http'
import type { Workspace } from '@/types/contract'

export const createWorkspace = () => request<{ key: string }>('/workspaces', { method: 'POST' })
export const getWorkspace = (key: string) => request<Workspace>(workspacePath(key))
