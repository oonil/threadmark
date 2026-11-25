import { Bot } from 'lucide-react'
import { Link } from 'react-router'
import { agentPath } from '@/app/paths'
import { Button } from '@/components/ui/button'
import type { AgentTemplate } from '@/types/contract'
import { useInstallAgent } from '../hooks/use-agent-library'

export function AgentLibraryItem({ workspaceKey, template }: { workspaceKey: string; template: AgentTemplate }) {
  const install = useInstallAgent(workspaceKey, template.name)
  return (
    <li className="rounded-lg border p-4">
      <div className="flex flex-wrap items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
          <Bot aria-hidden className="size-5" />
        </span>
        <div className="min-w-0 flex-1 basis-40">
          <h2 className="font-semibold">{template.displayName}</h2>
          <p className="text-xs text-muted-foreground">@{template.name}</p>
          <p className="mt-1 text-sm text-muted-foreground">{template.description}</p>
        </div>
        {template.installed ? (
          <div className="flex min-h-11 items-center gap-2 text-sm">
            <span className="text-muted-foreground">Installed</span>
            <Link className="text-link hover:underline" to={agentPath(workspaceKey, template.name)}>View agent</Link>
          </div>
        ) : (
          <Button type="button" className="min-h-11" disabled={install.isPending} onClick={() => install.mutate()}>
            {install.isPending ? 'Adding…' : install.isError ? 'Try again' : 'Add to workspace'}
          </Button>
        )}
      </div>
      {!template.installed && install.isError && <p role="alert" className="mt-2 text-sm text-destructive">{install.error.message}</p>}
    </li>
  )
}
