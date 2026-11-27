import { Bell, CircleHelp, Library, Menu, QrCode, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { brand } from '@/app/brand'
import { agentLibraryPath, channelPath, notificationsPath, workspaceGuidePath, workspacePath } from '@/app/paths'
import { Button } from '@/components/ui/button'
import { Sidebar, useSidebar } from '@/components/ui/sidebar'
import { ChannelList, NewChannelDialog, type ChannelOutletContext } from '@/features/channels'
import { cn } from '@/lib/utils'
import type { AgentInfo, Channel } from '@/types/contract'
import { useCacheChannel, useForgetChannel } from '../hooks/use-workspace'
import { WorkspaceAgents } from './workspace-agents'
import { WorkspaceMenu } from './workspace-menu'

export type WorkspaceContext = ChannelOutletContext & { onCreate: () => void }

export function WorkspaceFrame({ workspaceKey, channels, agents, filesEnabled }: {
  workspaceKey: string
  channels: Channel[]
  agents: AgentInfo[]
  filesEnabled?: boolean
}) {
  const [createOpen, setCreateOpen] = useState(false)
  const { isMobile, setOpenMobile } = useSidebar()
  const navigate = useNavigate()
  const cacheChannel = useCacheChannel(workspaceKey)
  const forgetChannel = useForgetChannel(workspaceKey)

  function openCreate() {
    setOpenMobile(false)
    setCreateOpen(true)
  }

  function onCreated(channel: Channel) {
    cacheChannel(channel)
    setCreateOpen(false)
    void navigate(channelPath(workspaceKey, channel.id))
  }

  function onChannelDeleted(channelId: string) {
    void navigate(workspacePath(workspaceKey), { replace: true })
    void forgetChannel(channelId)
  }

  return (
    <>
      <header className="flex h-14 shrink-0 items-center gap-2 bg-sidebar px-2 text-white md:hidden">
        <Button variant="ghost" size="icon-sm" className="size-11 hover:bg-sidebar-accent hover:text-white"
          aria-label="Open channels" onClick={() => setOpenMobile(true)}><Menu aria-hidden /></Button>
        <Link to="/" className="text-base font-semibold">{brand}</Link>
      </header>
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar className="h-dvh">
          <div className="flex min-h-15 shrink-0 items-center justify-between px-3">
            <WorkspaceMenu workspaceKey={workspaceKey} />
            {isMobile && <Button variant="ghost" size="icon-sm" className="size-11 hover:bg-sidebar-accent hover:text-white"
              aria-label="Close" onClick={() => setOpenMobile(false)}><X aria-hidden /></Button>}
          </div>
          <div className="min-h-0 flex-1 overflow-auto pb-3">
            <nav aria-label="Workspace tools" className="px-3 pt-3">
              <NavLink to={notificationsPath(workspaceKey)} onClick={() => setOpenMobile(false)}
                className={({ isActive }) => cn('flex min-h-8 items-center gap-2 rounded-md px-3 py-1.5 text-sm max-md:min-h-11',
                  isActive ? 'bg-sidebar-primary font-medium text-sidebar-primary-foreground' : 'hover:bg-sidebar-accent hover:text-white')}>
                <Bell aria-hidden className="size-4 shrink-0 opacity-80" />Notifications
              </NavLink>
              <NavLink to={agentLibraryPath(workspaceKey)} onClick={() => setOpenMobile(false)}
                className={({ isActive }) => cn('flex min-h-8 items-center gap-2 rounded-md px-3 py-1.5 text-sm max-md:min-h-11',
                  isActive ? 'bg-sidebar-primary font-medium text-sidebar-primary-foreground' : 'hover:bg-sidebar-accent hover:text-white')}>
                <Library aria-hidden className="size-4 shrink-0 opacity-80" />Agent Library
              </NavLink>
              <NavLink to={workspaceGuidePath(workspaceKey)} onClick={() => setOpenMobile(false)}
                className={({ isActive }) => cn('flex min-h-8 items-center gap-2 rounded-md px-3 py-1.5 text-sm max-md:min-h-11',
                  isActive ? 'bg-sidebar-primary font-medium text-sidebar-primary-foreground' : 'hover:bg-sidebar-accent hover:text-white')}>
                <CircleHelp aria-hidden className="size-4 shrink-0 opacity-80" />How it works
              </NavLink>
            </nav>
            <ChannelList workspaceKey={workspaceKey} channels={channels} onCreate={openCreate}
              onSelect={() => setOpenMobile(false)} />
            <WorkspaceAgents workspaceKey={workspaceKey} agents={agents} onSelect={() => setOpenMobile(false)} />
          </div>
          <div className="shrink-0 border-t border-sidebar-border p-3">
            <NavLink to={`${workspacePath(workspaceKey)}/share`} onClick={() => setOpenMobile(false)}
              className={({ isActive }) => cn('flex min-h-11 items-center gap-3 rounded-md px-3 py-3 text-sm',
                isActive ? 'bg-sidebar-primary text-sidebar-primary-foreground' : 'hover:bg-sidebar-accent hover:text-white')}>
              <QrCode aria-hidden className="size-5 shrink-0" />
              <span className="min-w-0">
                <span className="block font-medium">Open on another device</span>
                <span className="mt-0.5 block text-xs opacity-80">Scan a QR code or copy your link</span>
              </span>
            </NavLink>
          </div>
        </Sidebar>
        <Outlet context={{ workspaceKey, channels, agents, filesEnabled, onCreate: openCreate, onChannelUpdated: cacheChannel, onChannelDeleted } satisfies WorkspaceContext} />
      </div>
      <NewChannelDialog workspaceKey={workspaceKey} open={createOpen} onOpenChange={setCreateOpen} onCreated={onCreated} />
    </>
  )
}
