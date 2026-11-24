import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Menu, Plane } from 'lucide-react'
import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { Link, Navigate, Outlet, useNavigate, useOutletContext, useParams } from 'react-router'
import { AppSidebar } from '@/components/app-sidebar'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { workspaceQuery } from '@/hooks/workspace-queries'
import { ApiError, createChannel } from '@/lib/api'
import { channelPath } from '@/lib/paths'
import { saveWorkspace } from '@/lib/storage'
import type { Channel } from '@/lib/types'
import { Placeholder } from './placeholder'

export type WorkspaceContext = { workspaceKey: string; channels: Channel[]; onCreate: () => void }

export function WorkspaceLayout() {
  const workspaceKey = useParams().key!
  return <WorkspaceView key={workspaceKey} workspaceKey={workspaceKey} />
}

function WorkspaceView({ workspaceKey }: { workspaceKey: string }) {
  const query = useQuery(workspaceQuery(workspaceKey))
  const [createOpen, setCreateOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  useEffect(() => {
    if (query.data) saveWorkspace(workspaceKey)
  }, [query.data, workspaceKey])

  if (query.isPending) return <main className="p-6" role="status">Loading workspace…</main>
  if (query.isError) {
    if (query.error instanceof ApiError && query.error.status === 404) {
      return <Placeholder title="Workspace not found" />
    }
    return (
      <main className="space-y-3 p-6">
        <p role="alert">Could not load workspace. {query.error.message}</p>
        <Button onClick={() => void query.refetch()} disabled={query.isFetching}>Try again</Button>
      </main>
    )
  }

  const channels = query.data.channels
  const onCreate = () => {
    setDrawerOpen(false)
    setCreateOpen(true)
  }

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b bg-indigo-950 px-4 text-white">
        <Button variant="ghost" size="icon-sm" className="md:hidden" aria-label="Open channels"
          onClick={() => setDrawerOpen(true)}><Menu aria-hidden /></Button>
        <Link to="/" className="flex items-center gap-2 font-semibold"><Plane aria-hidden className="size-4" /> Go Fly</Link>
      </header>
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-60 shrink-0 flex-col border-r bg-sidebar md:flex">
          <AppSidebar workspaceKey={workspaceKey} channels={channels} onCreate={onCreate} />
        </aside>
        <Outlet context={{ workspaceKey, channels, onCreate } satisfies WorkspaceContext} />
      </div>
      <Dialog open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DialogContent className="top-0 left-0 flex h-dvh w-64 max-w-full translate-x-0 translate-y-0 flex-col gap-0 rounded-none p-0">
          <DialogTitle className="sr-only">Workspace navigation</DialogTitle>
          <div className="h-10 shrink-0" />
          <AppSidebar workspaceKey={workspaceKey} channels={channels} onSelect={() => setDrawerOpen(false)} onCreate={onCreate} />
        </DialogContent>
      </Dialog>
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New channel</DialogTitle>
            <DialogDescription>Use up to 40 lowercase letters, numbers, or dashes.</DialogDescription>
          </DialogHeader>
          {createOpen && <NewChannelForm workspaceKey={workspaceKey} onCreated={(channel) => {
            queryClient.setQueryData(workspaceQuery(workspaceKey).queryKey, (data) =>
              data && { ...data, channels: [...data.channels, channel] })
            void queryClient.invalidateQueries(workspaceQuery(workspaceKey))
            setCreateOpen(false)
            void navigate(channelPath(workspaceKey, channel.id))
          }} />}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function NewChannelForm({ workspaceKey, onCreated }: {
  workspaceKey: string
  onCreated: (channel: Channel) => void
}) {
  const [name, setName] = useState('')
  const create = useMutation({
    mutationFn: (value: string) => createChannel(workspaceKey, value),
    onSuccess: onCreated,
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    if (name.trim() && !create.isPending) create.mutate(name.trim())
  }

  return (
    <form className="grid gap-3" onSubmit={submit}>
      <label htmlFor="channel-name" className="font-medium">Channel name</label>
      <Input id="channel-name" value={name} maxLength={40} onChange={(event) => setName(event.target.value)}
        disabled={create.isPending} placeholder="e.g. reading-list" />
      {create.isError && <p role="alert" className="text-destructive">{create.error.message}</p>}
      <Button className="justify-self-end" type="submit" disabled={!name.trim() || create.isPending}>
        {create.isPending ? 'Creating…' : 'Create channel'}
      </Button>
    </form>
  )
}

export function WorkspaceHome() {
  const { workspaceKey, channels, onCreate } = useOutletContext<WorkspaceContext>()
  if (channels[0]) return <Navigate replace to={channelPath(workspaceKey, channels[0].id)} />
  return (
    <main className="grid min-w-0 flex-1 place-items-center px-6 text-center">
      <div>
        <h1 className="text-xl font-semibold">Create your first channel</h1>
        <p className="mt-2 text-sm text-muted-foreground">Use channels to group your notes and links.</p>
        <Button className="mt-4" onClick={onCreate}>New channel</Button>
      </div>
    </main>
  )
}
