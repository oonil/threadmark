import { cn } from '@/lib/utils'
import type { AgentRunStatus } from '@/types/contract'

const statusLabel: Record<AgentRunStatus, string> = {
  queued: 'Queued',
  working: 'Working',
  completed: 'Completed',
  failed: 'Failed',
}

export function RunStatus({ status }: { status: AgentRunStatus }) {
  return (
    <span className={cn('text-xs font-medium', {
      'text-muted-foreground': status === 'queued' || status === 'completed',
      'text-pending': status === 'working',
      'text-destructive': status === 'failed',
    })}>
      {statusLabel[status]}
    </span>
  )
}
