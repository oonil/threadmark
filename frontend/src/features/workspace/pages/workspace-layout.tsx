import { useEffect, type CSSProperties } from 'react'
import { useParams } from 'react-router'
import { ErrorState } from '@/components/layout/error-state'
import { LoadingState } from '@/components/layout/loading-state'
import { SidebarProvider } from '@/components/ui/sidebar'
import { ApiError } from '@/lib/http'
import { NotFoundPage } from '@/pages/not-found-page'
import { WorkspaceFrame } from '../components/workspace-frame'
import { useWorkspace } from '../hooks/use-workspace'
import { saveWorkspace } from '../lib/saved-key'

const sidebarStyle = { '--sidebar-width': '16.25rem' } as CSSProperties

export function WorkspaceLayout() {
  const workspaceKey = useParams().key!
  const query = useWorkspace(workspaceKey)

  useEffect(() => {
    if (query.data) saveWorkspace(workspaceKey)
  }, [query.data, workspaceKey])

  if (query.isPending) return <main><LoadingState className="p-6">Loading workspace…</LoadingState></main>
  if (query.isError) {
    if (query.error instanceof ApiError && query.error.status === 404) {
      return <NotFoundPage title="Workspace not found" />
    }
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
