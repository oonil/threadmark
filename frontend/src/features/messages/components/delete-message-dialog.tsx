import { ConfirmDeleteDialog } from '@/components/layout/confirm-delete-dialog'
import type { Message } from '@/types/contract'
import { useDeleteMessage } from '../hooks/use-delete-message'

export function DeleteMessageDialog({ workspaceKey, message, onClose, onDeleted }: {
  workspaceKey: string
  message: Message
  onClose: () => void
  onDeleted?: (message: Message) => void
}) {
  const deletion = useDeleteMessage(workspaceKey, message, () => {
    onClose()
    onDeleted?.(message)
  })

  return <ConfirmDeleteDialog open onOpenChange={(open) => { if (!open) onClose() }}
    label={message.parentId ? 'Delete reply' : 'Delete message'}
    description={message.parentId ? 'This reply will be hidden from the thread.' : 'This message and its replies will be hidden.'}
    pending={deletion.isPending} error={deletion.error?.message} onDelete={() => deletion.mutate()} />
}
