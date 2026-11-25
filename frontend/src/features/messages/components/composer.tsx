import { Paperclip, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { AgentInfo } from '@/types/contract'
import { useAttachments } from '../hooks/use-attachments'
import { usePostMessage } from '../hooks/use-post-message'
import { ComposerField } from './composer-field'

export function Composer({ workspaceKey, channelId, channelName, parentId, agents, filesEnabled }: {
  workspaceKey: string
  channelId: string
  channelName?: string
  parentId?: string
  agents?: AgentInfo[]
  filesEnabled?: boolean
}) {
  const submitMessage = usePostMessage(workspaceKey, channelId, parentId)

  const attachments = useAttachments(workspaceKey, channelId)
  const locked = attachments.pending || submitMessage.isPending

  return <ComposerField channelName={channelName} reply={Boolean(parentId)} agents={agents}
    pending={locked} error={attachments.error ?? submitMessage.error?.message}
    hasAttachments={attachments.files.length > 0}
    attachmentPicker={filesEnabled && (
      <label aria-label="Attach file" title="Attach file (up to 5 MiB)"
        className="relative grid size-8 place-items-center rounded-md hover:bg-accent focus-within:ring-2 max-md:size-11">
        <Paperclip aria-hidden className="size-4" />
        <input type="file" aria-label="Attach file" className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-default"
          disabled={locked || attachments.files.length >= 3} onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            if (file) attachments.add(file)
            event.currentTarget.value = ''
          }} />
      </label>
    )}
    attachmentPreview={<>
      {attachments.uploading && <p role="status" className="px-2 pb-2 text-xs text-muted-foreground">Uploading file…</p>}
      {attachments.files.length > 0 && (
        <ul aria-label="Files to send" className="flex flex-wrap gap-1 px-2 pb-2">
          {attachments.files.map(({ id, filename }) => (
            <li key={id} className="flex max-w-full items-center gap-1 rounded bg-muted pl-2 text-sm">
              <span className="min-w-0 truncate">{filename}</span>
              <Button type="button" size="icon-sm" variant="ghost" aria-label={`Remove ${filename}`}
                disabled={locked} onClick={() => attachments.remove(id)}><X aria-hidden /></Button>
            </li>
          ))}
        </ul>
      )}
    </>}
    onSend={(body, clear) => submitMessage.mutate({ body, fileIds: attachments.files.map(({ id }) => id) }, {
      onSuccess: () => { attachments.clear(); clear() },
    })} />
}
