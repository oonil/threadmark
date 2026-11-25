import { X } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router'
import { ErrorState } from '@/components/layout/error-state'
import type { AgentInfo, Message } from '@/types/contract'
import { ThreadContent } from './thread-content'

export function ThreadPanel({ workspaceKey, root, closePath, channelName, agents, filesEnabled }: {
  workspaceKey: string
  root?: Message
  closePath: string
  channelName: string
  agents: AgentInfo[]
  filesEnabled?: boolean
}) {
  const navigate = useNavigate()
  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented &&
        !(event.target instanceof Element && event.target.closest('[role="dialog"], [role="menu"]'))) {
        void navigate(closePath)
      }
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [closePath, navigate])

  return (
    <aside aria-label="Thread" className="thread-panel flex min-w-0 flex-1 flex-col bg-background md:max-w-[min(440px,48%)] md:border-l">
      <header className="flex min-h-15 shrink-0 items-center justify-between px-4">
        <div>
          <h2 className="text-lg font-semibold">Thread</h2>
          <p className="text-xs text-muted-foreground">#{channelName}</p>
        </div>
        <Link aria-label="Close thread" className="grid size-11 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground md:size-8" to={closePath}>
          <X aria-hidden className="size-4" />
        </Link>
      </header>
      {root ? <ThreadContent key={root.id} workspaceKey={workspaceKey} root={root} agents={agents} filesEnabled={filesEnabled} onRootDeleted={() => void navigate(closePath, { replace: true })} /> :
        <ErrorState className="p-6">Thread not found.</ErrorState>}
    </aside>
  )
}
