import { Link } from 'react-router'
import { workspacePath } from '@/app/paths'
import { Button } from '@/components/ui/button'
import { JoinForm } from '../components/join-form'
import { WorkspaceEntry } from '../components/workspace-entry'
import { useCreateWorkspace } from '../hooks/use-workspace'
import { getSavedWorkspace } from '../lib/saved-key'

export function LandingPage() {
  const saved = getSavedWorkspace()
  const create = useCreateWorkspace()

  return (
    <WorkspaceEntry title="Go Fly">
      <p className="mt-2 text-sm text-muted-foreground">Save notes and links in channels, and keep follow-ups in threads.</p>
      <div className="my-6 grid gap-3">
        <Button onClick={() => create.mutate()} disabled={create.isPending}>
          {create.isPending ? 'Creating…' : 'Create workspace'}
        </Button>
        {create.isError && <p role="alert" className="text-sm text-destructive">{create.error.message}</p>}
        {saved && <Link to={workspacePath(saved)} className="text-center text-sm font-medium underline underline-offset-4">
          Continue to your workspace
        </Link>}
      </div>
      <div className="border-t pt-6"><JoinForm /></div>
    </WorkspaceEntry>
  )
}
