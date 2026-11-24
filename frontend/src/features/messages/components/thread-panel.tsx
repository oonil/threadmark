import { X } from 'lucide-react'
import { Link } from 'react-router'
import { ErrorState } from '@/components/layout/error-state'
import type { Message } from '@/types/contract'
import { ThreadContent } from './thread-content'

export function ThreadPanel({ workspaceKey, root, closePath }: {
  workspaceKey: string
  root?: Message
  closePath: string
}) {
  return (
    <aside aria-label="Thread" className="flex min-w-0 flex-1 flex-col border-l bg-background md:max-w-[48%] lg:max-w-md">
      <header className="flex min-h-14 shrink-0 items-center justify-between border-b px-4 sm:px-6">
        <h2 className="font-semibold">Thread</h2>
        <Link aria-label="Close thread" className="rounded p-2 hover:bg-muted" to={closePath}>
          <X aria-hidden className="size-4" />
        </Link>
      </header>
      {root ? <ThreadContent key={root.id} workspaceKey={workspaceKey} root={root} /> :
        <ErrorState className="p-6">Thread not found.</ErrorState>}
    </aside>
  )
}
