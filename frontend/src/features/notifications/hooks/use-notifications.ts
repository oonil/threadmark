import { useQuery } from '@tanstack/react-query'
import { getNotifications } from '../api/notifications.api'

export const notificationsKey = (workspaceKey: string) => ['notifications', workspaceKey] as const

export function useNotifications(workspaceKey: string) {
  return useQuery({
    queryKey: notificationsKey(workspaceKey),
    queryFn: () => getNotifications(workspaceKey),
    refetchInterval: (query) => query.state.data?.runs.some(({ status }) =>
      status === 'queued' || status === 'working') ? 2000 : false,
  })
}
