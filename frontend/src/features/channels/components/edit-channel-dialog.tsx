import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import type { Channel } from '@/types/contract'
import { useUpdateChannel } from '../hooks/use-channels'
import { ChannelForm } from './channel-form'

export function EditChannelDialog({ workspaceKey, channel, onUpdated }: {
  workspaceKey: string
  channel: Channel
  onUpdated: (channel: Channel) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="icon" className="size-11 text-muted-foreground md:size-8"
        aria-label="Edit channel" title="Edit channel" />}>
        <Pencil aria-hidden className="size-4" />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit channel</DialogTitle>
          <DialogDescription>Use up to 40 lowercase letters, numbers, or dashes.</DialogDescription>
        </DialogHeader>
        {open && <EditChannelForm workspaceKey={workspaceKey} channel={channel} onUpdated={(updated) => {
          onUpdated(updated)
          setOpen(false)
        }} />}
      </DialogContent>
    </Dialog>
  )
}

function EditChannelForm({ workspaceKey, channel, onUpdated }: {
  workspaceKey: string
  channel: Channel
  onUpdated: (channel: Channel) => void
}) {
  const update = useUpdateChannel(workspaceKey, channel.id, onUpdated)
  return <ChannelForm channel={channel} pending={update.isPending} error={update.error?.message} onSubmit={update.mutate} />
}
