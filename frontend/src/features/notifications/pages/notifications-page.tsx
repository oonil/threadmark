import { ChevronRight } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { brand } from '@/app/brand'
import { threadPath } from '@/app/paths'
import { EmptyState } from '@/components/layout/empty-state'
import { ErrorState } from '@/components/layout/error-state'
import { LoadingState } from '@/components/layout/loading-state'
import { Badge } from '@/components/ui/badge'
import { RunStatus } from '@/features/agents'
import { RunTimeline } from '../components/run-timeline'
import { useNotifications } from '../hooks/use-notifications'

const runDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export function NotificationsPage() {
  const { key = '' } = useParams()
  const notifications = useNotifications(key)

  return (
    <main className="min-h-0 min-w-0 flex-1 overflow-auto px-4 py-5 md:px-8 md:py-7">
      <title>{`Notifications · ${brand}`}</title>
      <div className="mx-auto max-w-3xl">
        <h1 className="text-xl font-semibold">Notifications</h1>
        {notifications.isPending && <LoadingState className="mt-6">Loading agent runs…</LoadingState>}
        {notifications.isError && (
          <ErrorState className="mt-6" onRetry={() => void notifications.refetch()} retrying={notifications.isFetching}>
            Couldn’t load agent runs.
          </ErrorState>
        )}
        {notifications.data && (notifications.data.runs.length === 0 ? (
          <EmptyState className="mt-4">No agent runs yet.</EmptyState>
        ) : (
          <ul aria-label="Agent runs" className="mt-4 space-y-1">
            {notifications.data.runs.map((run) => (
              <li key={run.id}>
                <Link to={threadPath(key, run.channelId, run.threadId)}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-md px-2 py-2 hover:bg-muted">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-medium">@{run.agent}</span>
                      {run.mode === 'mock' && <Badge variant="outline">Mock</Badge>}
                      {run.mode === 'pi' && <Badge variant="outline">Pi</Badge>}
                      <RunStatus status={run.status} />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                      <span className="break-all">#{run.channelName}</span>
                      <time dateTime={run.createdAt}>{runDate.format(new Date(run.createdAt))}</time>
                    </div>
                    {run.error && <p className="mt-1 text-sm text-destructive">{run.error}</p>}
                  </div>
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                </Link>
                <RunTimeline steps={run.steps} />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </main>
  )
}
