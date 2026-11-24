import { Hash, Plus } from 'lucide-react'
import { NavLink } from 'react-router'
import { Button } from '@/components/ui/button'
import { channelPath } from '@/app/paths'
import { EmptyState } from '@/components/layout/empty-state'
import { cn } from '@/lib/utils'
import type { Channel } from '@/types/contract'

export function ChannelList({ workspaceKey, channels, onSelect, onCreate }: {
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
      {channels.length === 0 && <EmptyState className="px-2">No channels yet.</EmptyState>}
      <ul className="space-y-1 overflow-auto">
        {channels.map((channel) => (
          <li key={channel.id}>
            <NavLink to={channelPath(workspaceKey, channel.id)} onClick={onSelect}
              className={({ isActive }) => cn('flex items-center gap-2 rounded-md px-2 py-2 text-sm', isActive
                ? 'bg-brand-soft font-medium text-brand-soft-foreground' : 'text-sidebar-foreground hover:bg-sidebar-accent')}>
              <Hash aria-hidden className="size-4 shrink-0" />
              <span className="truncate">{channel.name}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
