import { Menu, Plane, X } from 'lucide-react'
import { useState } from 'react'
import { Link, Outlet, useNavigate } from 'react-router'
import { channelPath } from '@/app/paths'
import { Button } from '@/components/ui/button'
import { Sidebar, useSidebar } from '@/components/ui/sidebar'
import { ChannelList, NewChannelDialog } from '@/features/channels'
import type { ChannelOutletContext } from '@/features/channels'
import type { Channel } from '@/types/contract'
import { useCacheChannel } from '../hooks/use-workspace'

export type WorkspaceContext = ChannelOutletContext & { onCreate: () => void }

export function WorkspaceFrame({ workspaceKey, channels }: ChannelOutletContext) {
  const [createOpen, setCreateOpen] = useState(false)
  const { isMobile, setOpenMobile } = useSidebar()
  const navigate = useNavigate()
  const cacheChannel = useCacheChannel(workspaceKey)

  function openCreate() {
    setOpenMobile(false)
    setCreateOpen(true)
  }

  function onCreated(channel: Channel) {
    cacheChannel(channel)
    setCreateOpen(false)
    void navigate(channelPath(workspaceKey, channel.id))
  }

  return (
    <>
      <header className="flex h-14 shrink-0 items-center gap-3 border-b bg-brand-header px-4 text-brand-foreground">
        <Button variant="ghost" size="icon-sm" className="md:hidden" aria-label="Open channels"
          onClick={() => setOpenMobile(true)}><Menu aria-hidden /></Button>
        <Link to="/" className="flex items-center gap-2 font-semibold"><Plane aria-hidden className="size-4" /> Go Fly</Link>
      </header>
      <div className="flex min-h-0 flex-1">
        <Sidebar className="top-14 h-[calc(100dvh-3.5rem)]">
          {isMobile && <div className="relative h-10 shrink-0">
            <Button variant="ghost" size="icon-sm" className="absolute top-2 right-2" aria-label="Close"
              onClick={() => setOpenMobile(false)}><X aria-hidden /></Button>
          </div>}
          <ChannelList workspaceKey={workspaceKey} channels={channels} onCreate={openCreate}
            onSelect={() => setOpenMobile(false)} />
        </Sidebar>
        <Outlet context={{ workspaceKey, channels, onCreate: openCreate } satisfies WorkspaceContext} />
      </div>
      <NewChannelDialog workspaceKey={workspaceKey} open={createOpen} onOpenChange={setCreateOpen} onCreated={onCreated} />
    </>
  )
}
