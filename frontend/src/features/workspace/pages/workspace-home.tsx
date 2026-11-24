import { Navigate, useOutletContext } from 'react-router'
import { channelPath } from '@/app/paths'
import { EmptyState } from '@/components/layout/empty-state'
import { Button } from '@/components/ui/button'
import type { WorkspaceContext } from '../components/workspace-frame'

export function WorkspaceHome() {
  const { workspaceKey, channels, onCreate } = useOutletContext<WorkspaceContext>()
  if (channels[0]) return <Navigate replace to={channelPath(workspaceKey, channels[0].id)} />
  return (
    <main className="grid min-w-0 flex-1 place-items-center px-6 text-center">
      <div>
        <h1 className="text-xl font-semibold">Create your first channel</h1>
        <EmptyState className="mt-2">Use channels to group your notes and links.</EmptyState>
        <Button className="mt-4" onClick={onCreate}>New channel</Button>
      </div>
    </main>
  )
}
