import { useParams } from 'react-router'
import { brand } from '@/app/brand'
import { EmptyState } from '@/components/layout/empty-state'
import { ErrorState } from '@/components/layout/error-state'
import { LoadingState } from '@/components/layout/loading-state'
import { AgentLibraryItem } from '../components/agent-library-item'
import { CreateAgentDialog } from '../components/create-agent-dialog'
import { useAgentLibrary } from '../hooks/use-agent-library'

export function AgentLibraryPage() {
  const { key: workspaceKey = '' } = useParams()
  const library = useAgentLibrary(workspaceKey)

  return (
    <main className="min-h-0 min-w-0 flex-1 overflow-auto px-4 py-5 md:px-8 md:py-7">
      <title>{`Agent Library · ${brand}`}</title>
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">Agent Library</h1>
            <p className="mt-1 text-sm text-muted-foreground">Add or create an agent for this workspace’s threads.</p>
          </div>
          <CreateAgentDialog workspaceKey={workspaceKey} />
        </div>
        {library.isPending && <LoadingState className="mt-6">Loading agents…</LoadingState>}
        {library.isError && <ErrorState className="mt-6" onRetry={() => void library.refetch()} retrying={library.isFetching}>
          Couldn’t load the Agent Library.
        </ErrorState>}
        {library.data && (library.data.agents.length ? (
          <ul className="mt-5 space-y-3">
            {library.data.agents.map((template) => (
              <AgentLibraryItem key={template.name} workspaceKey={workspaceKey} template={template} />
            ))}
          </ul>
        ) : <EmptyState className="mt-5">There are no agents in the library yet.</EmptyState>)}
      </div>
    </main>
  )
}
