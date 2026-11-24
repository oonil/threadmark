import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { Channel } from '@/types/contract'
import { NewChannelForm } from './new-channel-form'

export function NewChannelDialog({ workspaceKey, open, onOpenChange, onCreated }: {
  workspaceKey: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (channel: Channel) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New channel</DialogTitle>
          <DialogDescription>Use up to 40 lowercase letters, numbers, or dashes.</DialogDescription>
        </DialogHeader>
        {open && <NewChannelForm workspaceKey={workspaceKey} onCreated={onCreated} />}
      </DialogContent>
    </Dialog>
  )
}
