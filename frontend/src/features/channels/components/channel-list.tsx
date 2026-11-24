import { ChevronDown, Hash, Plus } from 'lucide-react'
import { NavLink } from 'react-router'
import { channelPath } from '@/app/paths'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { cn } from '@/lib/utils'
import type { Channel } from '@/types/contract'

export function ChannelList({ workspaceKey, channels, onSelect, onCreate }: {
  workspaceKey: string
  channels: Channel[]
  onSelect?: () => void
  onCreate: () => void
}) {
  return (
    <nav aria-label="Channels" className="px-3 pt-3">
      <Collapsible defaultOpen>
        <div className="mb-1 flex items-center justify-between">
          <CollapsibleTrigger className="group flex min-h-8 items-center gap-1 rounded-md px-2 text-sm font-medium hover:bg-sidebar-accent max-md:min-h-11">
            <ChevronDown aria-hidden className="size-3.5 group-data-panel-closed:-rotate-90" />
            Channels
          </CollapsibleTrigger>
          <Button variant="ghost" size="icon-sm" className="size-8 text-sidebar-foreground hover:bg-sidebar-accent hover:text-white max-md:size-11"
            aria-label="New channel" onClick={onCreate}><Plus aria-hidden className="size-4" /></Button>
        </div>
        <CollapsibleContent>
          {channels.length === 0 && <p className="px-2 text-xs opacity-90">No channels yet.</p>}
          <ul className="space-y-0.5 pb-2">
            {channels.map((channel) => (
              <li key={channel.id}>
                <NavLink to={channelPath(workspaceKey, channel.id)} onClick={onSelect}
                  className={({ isActive }) => cn('flex min-h-8 items-center gap-2 rounded-md px-3 py-1.5 text-sm max-md:min-h-11',
                    isActive ? 'bg-sidebar-primary font-medium text-sidebar-primary-foreground' : 'hover:bg-sidebar-accent hover:text-white')}>
                  <Hash aria-hidden className="size-4 shrink-0 opacity-80" />
                  <span className="truncate">{channel.name}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </CollapsibleContent>
      </Collapsible>
    </nav>
  )
}
