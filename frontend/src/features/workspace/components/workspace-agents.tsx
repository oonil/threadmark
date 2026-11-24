import { Bot, ChevronDown } from 'lucide-react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import type { AgentInfo } from '@/types/contract'

export function WorkspaceAgents({ agents, onSelect }: {
  agents: AgentInfo[]
  onSelect: (name: string) => void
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
              <button type="button" onClick={() => onSelect(agent.name)}
                className="flex min-h-8 w-full items-center gap-2 rounded-md px-3 text-left text-sm hover:bg-sidebar-accent hover:text-white max-md:min-h-11">
                <span className="grid size-5 shrink-0 place-items-center rounded bg-white/10"><Bot aria-hidden className="size-3" /></span>
                {agent.name}
                {agent.available === false && <span className="ml-auto text-xs opacity-80">Unavailable</span>}
              </button>
            </li>)}
          </ul>
        </CollapsibleContent>
      </Collapsible>
    </section>
  )
}
