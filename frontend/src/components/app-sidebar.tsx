import { Hash, Plus } from 'lucide-react'
import { NavLink } from 'react-router'
import { Button } from '@/components/ui/button'
import { channelPath } from '@/lib/paths'
import type { Channel } from '@/lib/types'

export function AppSidebar({ workspaceKey, channels, onSelect, onCreate }: {
  workspaceKey: string
  channels: Channel[]
  onSelect?: () => void
  onCreate: () => void
}) {
  return (
    <nav aria-label="Channels" className="flex min-h-0 flex-1 flex-col px-3 py-4">
      <div className="mb-2 flex items-center justify-between px-2">
        <h2 className="text-sm font-semibold">Channels</h2>
        <Button variant="ghost" size="icon-sm" aria-label="New channel" onClick={onCreate}>
          <Plus aria-hidden />
        </Button>
      </div>
      {channels.length === 0 && <p className="px-2 text-sm text-muted-foreground">No channels yet.</p>}
      <ul className="space-y-1 overflow-auto">
        {channels.map((channel) => (
          <li key={channel.id}>
            <NavLink to={channelPath(workspaceKey, channel.id)} onClick={onSelect}
              className={({ isActive }) => `flex items-center gap-2 rounded-md px-2 py-2 text-sm ${isActive
                ? 'bg-indigo-100 font-medium text-indigo-900' : 'text-sidebar-foreground hover:bg-sidebar-accent'}`}>
              <Hash aria-hidden className="size-4 shrink-0" />
              <span className="truncate">{channel.name}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
