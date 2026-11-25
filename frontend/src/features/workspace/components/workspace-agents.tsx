import { Bot, ChevronDown } from 'lucide-react'
import { NavLink } from 'react-router'
import { agentPath } from '@/app/paths'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { cn } from '@/lib/utils'
import type { AgentInfo } from '@/types/contract'

export function WorkspaceAgents({ workspaceKey, agents, onSelect }: {
  workspaceKey: string
  agents: AgentInfo[]
  onSelect: () => void
}) {
  if (agents.length === 0) return null

  return (
    <section className="px-3 pt-3">
      <Collapsible defaultOpen>
        <CollapsibleTrigger className="group mb-1 flex min-h-8 items-center gap-1 rounded-md px-2 text-sm font-medium hover:bg-sidebar-accent max-md:min-h-11">
          <ChevronDown aria-hidden className="size-3.5 group-data-panel-closed:-rotate-90" />
          Agents
        </CollapsibleTrigger>
        <CollapsibleContent>
          <ul className="space-y-0.5">
            {agents.map((agent) => <li key={agent.name}>
              <NavLink to={agentPath(workspaceKey, agent.name)} onClick={onSelect}
                className={({ isActive }) => cn('flex min-h-8 w-full items-center gap-2 rounded-md px-3 text-sm max-md:min-h-11',
                  isActive ? 'bg-sidebar-primary font-medium text-sidebar-primary-foreground' : 'hover:bg-sidebar-accent hover:text-white')}>
                <span className="grid size-5 shrink-0 place-items-center rounded bg-white/10"><Bot aria-hidden className="size-3" /></span>
                {agent.displayName}
                {agent.available === false && <span className="ml-auto text-xs opacity-80">Unavailable</span>}
              </NavLink>
            </li>)}
          </ul>
        </CollapsibleContent>
      </Collapsible>
    </section>
  )
}
