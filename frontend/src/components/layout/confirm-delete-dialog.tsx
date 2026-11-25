import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

export function ConfirmDeleteDialog({ open, onOpenChange, label, description, pending, error, onDelete }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  label: string
  description: string
  pending: boolean
  error?: string
  onDelete: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!pending) onOpenChange(next) }}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{label}?</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {error && <p role="alert" className="text-destructive">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={pending} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="destructive" disabled={pending} onClick={onDelete}>{pending ? 'Deleting…' : label}</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
