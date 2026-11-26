import { useEffect, type CSSProperties } from 'react'
import { useNavigate, useParams } from 'react-router'
import { ErrorState } from '@/components/layout/error-state'
import { LoadingState } from '@/components/layout/loading-state'
import { SidebarProvider } from '@/components/ui/sidebar'
import { ApiError } from '@/lib/http'
import { WorkspaceFrame } from '../components/workspace-frame'
import { useWorkspace } from '../hooks/use-workspace'
import { forgetSavedWorkspace, saveWorkspace } from '../lib/saved-key'

const sidebarStyle = { '--sidebar-width': '16.25rem' } as CSSProperties

export function WorkspaceLayout() {
  const workspaceKey = useParams().key!
  const query = useWorkspace(workspaceKey)
  const navigate = useNavigate()
  const missing = query.error instanceof ApiError && query.error.status === 404

  useEffect(() => {
    if (missing) {
      forgetSavedWorkspace(workspaceKey)
      void navigate('/', { replace: true })
    } else if (query.isSuccess && !query.isFetching) {
      saveWorkspace(workspaceKey)
    }
  }, [missing, navigate, query.isSuccess, query.isFetching, workspaceKey])

  if (query.isPending) return <main><LoadingState className="p-6">Loading workspace…</LoadingState></main>
  if (query.isError) {
    if (missing) return null
    return (
      <main>
        <ErrorState className="p-6" onRetry={() => void query.refetch()} retrying={query.isFetching}>
          Could not load workspace. {query.error.message}
        </ErrorState>
      </main>
    )
  }

  return (
    <SidebarProvider key={workspaceKey} open style={sidebarStyle} className="h-dvh min-h-0 flex-col overflow-hidden">
      <WorkspaceFrame workspaceKey={workspaceKey} channels={query.data.channels} agents={query.data.agents} filesEnabled={query.data.filesEnabled} />
    </SidebarProvider>
  )
}
