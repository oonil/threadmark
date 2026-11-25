import { Download } from 'lucide-react'
import type { Message } from '@/types/contract'
import { downloadAttachmentPath } from '../api/attachments.api'

export function AttachmentList({ message, workspaceKey }: { message: Message; workspaceKey?: string }) {
  if (!workspaceKey || !message.attachments?.length) return null
  return (
    <ul aria-label="Attachments" className="mt-1 space-y-1">
      {message.attachments.map(({ id, filename, size }) => (
        <li key={id}>
          <a href={downloadAttachmentPath(workspaceKey, message.channelId, id)}
            aria-label={`Download ${filename}`} referrerPolicy="no-referrer"
            className="inline-flex min-h-9 max-w-full items-center gap-2 rounded-md bg-muted px-2 py-1 text-sm text-link hover:underline max-md:min-h-11">
            <Download aria-hidden className="size-4 shrink-0" />
            <span className="wrap-anywhere">{filename}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{Math.max(1, Math.ceil(size / 1024))} KB</span>
          </a>
        </li>
      ))}
    </ul>
  )
}
