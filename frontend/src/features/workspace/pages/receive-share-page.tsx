import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { brand } from '@/app/brand'
import { channelPath } from '@/app/paths'
import { Button, buttonVariants } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { usePostMessage } from '@/features/messages'
import { ApiError } from '@/lib/http'
import { useWorkspace } from '../hooks/use-workspace'
import { forgetSavedWorkspace, getSavedWorkspace } from '../lib/saved-key'
import { sharedDraft } from '../lib/shared-draft'

export function ReceiveSharePage() {
  const [key] = useState(getSavedWorkspace)
  const [draft, setDraft] = useState(() => sharedDraft(window.location.search))

  return (
    <main className="mx-auto w-full max-w-lg px-5 py-10">
      <title>{`Save shared content · ${brand}`}</title>
      <h1 className="text-2xl font-semibold">Save to Threadmark</h1>
      {key ? <SaveSharedContent workspaceKey={key} draft={draft} onChange={setDraft} /> : (
        <div className="mt-4 space-y-4">
          <p className="text-muted-foreground">Open your workspace first, then share again.</p>
          <Link to="/" className={buttonVariants()}>Open workspace</Link>
        </div>
      )}
    </main>
  )
}

function SaveSharedContent({ workspaceKey, draft, onChange }: {
  workspaceKey: string; draft: string; onChange: (value: string) => void
}) {
  const workspace = useWorkspace(workspaceKey)
  const channel = workspace.data?.channels.find(({ name }) => name === 'unsorted')
  const submit = usePostMessage(workspaceKey, channel?.id ?? '')
  const navigate = useNavigate()
  const missing = workspace.error instanceof ApiError && workspace.error.status === 404
  const valid = draft.trim().length > 0 && draft.length <= 8000

  async function save() {
    if (!channel || !valid || submit.isPending) return
    try {
      const { agentReplies } = await submit.mutateAsync({ body: draft.trim() })
      toast.success('Saved to #unsorted')
      if (!agentReplies.length) void navigate(channelPath(workspaceKey, channel.id), { replace: true })
    } catch {
      // Keep the preview available for editing and retrying.
    }
  }

  return (
    <div className="mt-4 space-y-4">
      <p className="text-muted-foreground">Review your link or text. It will be saved to #unsorted.</p>
      <label htmlFor="shared-content" className="block text-sm font-medium">Shared content</label>
      <Textarea id="shared-content" rows={7} value={draft} disabled={submit.isPending}
        onChange={event => onChange(event.target.value)} aria-describedby="share-limit" />
      <p id="share-limit" className="text-sm text-muted-foreground">{draft.length.toLocaleString()} / 8,000 characters</p>
      {workspace.isPending && <p role="status">Opening workspace…</p>}
      {workspace.isError && (missing ? (
        <p role="alert">This workspace is unavailable. <Link to="/" className="text-link underline"
          onClick={() => forgetSavedWorkspace(workspaceKey)}>Open your workspace first, then share again.</Link></p>
      ) : (
        <p role="alert">Could not open your workspace. <button className="text-link underline"
          onClick={() => void workspace.refetch()}>Retry</button></p>
      ))}
      {workspace.isSuccess && !channel && <p role="alert">The #unsorted channel is unavailable.</p>}
      {draft.length > 8000 && <p role="alert">Shorten the content to 8,000 characters before saving.</p>}
      {submit.isError && <p role="alert">Could not save. {submit.error.message} Your draft is still here.</p>}
      <div className="flex gap-3">
        <Button disabled={!channel || !valid || submit.isPending} onClick={() => void save()}>
          {submit.isPending ? 'Saving…' : 'Save to #unsorted'}
        </Button>
        <Button variant="outline" disabled={submit.isPending} onClick={() => void navigate('/', { replace: true })}>Cancel</Button>
      </div>
    </div>
  )
}
