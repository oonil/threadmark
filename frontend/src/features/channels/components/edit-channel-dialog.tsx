import { Pencil } from 'lucide-react'
import { useRef, useState } from 'react'
import { ConfirmDeleteDialog } from '@/components/layout/confirm-delete-dialog'
import { IconTooltip } from '@/components/layout/icon-tooltip'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { Channel } from '@/types/contract'
import { useDeleteChannel, useUpdateChannel } from '../hooks/use-channels'
import { ChannelForm } from './channel-form'

export function EditChannelDialog({ workspaceKey, channel, onUpdated, onDeleted }: {
  workspaceKey: string
  channel: Channel
  onUpdated: (channel: Channel) => void
  onDeleted: () => void
}) {
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const removal = useDeleteChannel(workspaceKey, channel.id, onDeleted)
  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <IconTooltip label="Edit channel">
          <Button ref={trigger} variant="ghost" size="icon" className="size-11 text-muted-foreground md:size-8"
            aria-label="Edit channel" aria-haspopup="dialog" onClick={() => setOpen(true)}>
            <Pencil aria-hidden className="size-4" />
          </Button>
        </IconTooltip>
        <DialogContent finalFocus={trigger}>
          <DialogHeader>
            <DialogTitle>Edit channel</DialogTitle>
            <DialogDescription>Use up to 40 lowercase letters, numbers, or dashes.</DialogDescription>
          </DialogHeader>
          {open && <EditChannelForm workspaceKey={workspaceKey} channel={channel} onUpdated={(updated) => {
            onUpdated(updated)
            setOpen(false)
          }} />}
          <Button variant="ghost" className="justify-self-start text-destructive" onClick={() => {
            setOpen(false)
            removal.reset()
            setConfirming(true)
          }}>Delete channel</Button>
        </DialogContent>
      </Dialog>
      <ConfirmDeleteDialog open={confirming} onOpenChange={setConfirming} label="Delete channel"
        description={`#${channel.name} and all its messages and threads will be hidden.`}
        pending={removal.isPending} error={removal.error?.message} onDelete={() => removal.mutate()} />
    </>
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
