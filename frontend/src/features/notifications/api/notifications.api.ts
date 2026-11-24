import { notificationsPath } from '@/app/paths'
import { request } from '@/lib/http'
import type { AgentRun } from '@/types/contract'

export const getNotifications = (workspaceKey: string) =>
  request<{ runs: AgentRun[] }>(notificationsPath(workspaceKey))
