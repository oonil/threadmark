import { useMutation } from '@tanstack/react-query'
import { resetWorkspaces } from '../api/admin.api'

export function useResetWorkspaces() {
  return useMutation({ mutationFn: resetWorkspaces, retry: false })
}
