import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Send } from 'lucide-react'
import type { FormEvent } from 'react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { messagesQuery } from '@/hooks/workspace-queries'
import { postMessage } from '@/lib/api'

export function Composer({ workspaceKey, channelId, parentId }: {
  workspaceKey: string
  channelId: string
  parentId?: string
}) {
  const [body, setBody] = useState('')
  const queryClient = useQueryClient()
  const submitMessage = useMutation({
    mutationFn: (text: string) => postMessage(workspaceKey, channelId, text, parentId),
    onSuccess: () => {
      setBody('')
      void queryClient.invalidateQueries({ queryKey: messagesQuery(workspaceKey, channelId).queryKey.slice(0, 3) })
    },
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    if (body.trim() && !submitMessage.isPending) submitMessage.mutate(body)
  }

  const label = parentId ? 'Reply' : 'Message'

  return (
    <form onSubmit={submit} className="shrink-0 border-t bg-background p-3 sm:p-4">
      <div className="rounded-xl border px-3 py-2 focus-within:border-ring">
        <textarea className="block min-h-16 w-full resize-y bg-transparent py-1 text-sm outline-none"
          aria-label={label} placeholder={parentId ? 'Write a reply…' : 'Write a message or paste a link…'}
          value={body} maxLength={8000} disabled={submitMessage.isPending}
          onChange={(event) => setBody(event.target.value)} />
        <div className="flex items-center justify-end">
          <Button type="submit" size="sm" disabled={!body.trim() || submitMessage.isPending}>
            {submitMessage.isPending ? 'Sending…' : parentId ? 'Send reply' : 'Send message'}
            <Send aria-hidden />
          </Button>
        </div>
      </div>
      {submitMessage.isError && <p role="alert" className="mt-2 text-sm text-destructive">{submitMessage.error.message}</p>}
    </form>
  )
}
