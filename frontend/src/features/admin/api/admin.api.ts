import { json, request } from '@/lib/http'

export const resetWorkspaces = ({ token, confirmation }: { token: string; confirmation: string }) => {
  const init = json({ confirmation })
  return request<{ ok: true }>('/admin/reset', {
    ...init,
    headers: { ...init.headers, Authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
}
