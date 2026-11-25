import { ChevronDown } from 'lucide-react'
import { NavLink } from 'react-router'
import { agentPath } from '@/app/paths'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { cn } from '@/lib/utils'
import type { AgentInfo } from '@/types/contract'

const avatarColors = [
  'bg-violet-200 text-violet-950', 'bg-sky-200 text-sky-950',
  'bg-emerald-200 text-emerald-950', 'bg-amber-200 text-amber-950',
] as const

function avatarColor(name: string) {
  const index = Array.from(name).reduce((sum, letter) => sum + letter.charCodeAt(0), 0)
  return avatarColors[index % avatarColors.length]
}

export function WorkspaceAgents({ workspaceKey, agents, onSelect }: {
  workspaceKey: string
  agents: AgentInfo[]
  onSelect: () => void
}) {
  const visibleAgents = import.meta.env.DEV ? agents : agents.filter(({ name }) => name !== 'mock')
  if (visibleAgents.length === 0) return null

  return (
    <section className="px-3 pt-3">
      <Collapsible defaultOpen>
        <CollapsibleTrigger className="group mb-1 flex min-h-8 items-center gap-1 rounded-md px-2 text-sm font-medium hover:bg-sidebar-accent max-md:min-h-11">
          <ChevronDown aria-hidden className="size-3.5 group-data-panel-closed:-rotate-90" />
          Agents
        </CollapsibleTrigger>
        <CollapsibleContent>
          <ul className="space-y-0.5">
            {visibleAgents.map((agent) => <li key={agent.name}>
              <NavLink to={agentPath(workspaceKey, agent.name)} onClick={onSelect}
                className={({ isActive }) => cn('flex min-h-8 w-full items-center gap-2 rounded-md px-3 text-sm max-md:min-h-11',
                  isActive ? 'bg-sidebar-primary font-medium text-sidebar-primary-foreground' : 'hover:bg-sidebar-accent hover:text-white')}>
                <span aria-hidden className={cn('grid size-5 shrink-0 place-items-center rounded text-xs font-semibold', avatarColor(agent.name))}>
                  {Array.from(agent.displayName)[0]?.toUpperCase()}
                </span>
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
