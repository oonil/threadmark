import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ApiError } from '@/lib/http'
import { clearSavedWorkspace } from '@/features/workspace'
import { useResetWorkspaces } from '../hooks/use-reset-workspaces'

const confirmationText = 'DELETE ALL WORKSPACES'

export function AdminResetPage() {
  const [token, setToken] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [done, setDone] = useState(false)
  const reset = useResetWorkspaces()
  const queryClient = useQueryClient()

  function submit(event: FormEvent) {
    event.preventDefault()
    if (confirmation !== confirmationText || token.length < 32 || reset.isPending) return
    reset.mutate({ token, confirmation }, {
      onSuccess: () => {
        clearSavedWorkspace()
        queryClient.clear()
        setConfirmation('')
        setDone(true)
      },
      onSettled: () => setToken(''),
    })
  }

  return (
    <main className="mx-auto w-full max-w-lg px-5 py-10">
      <title>Reset all workspaces · Threadmark</title>
      <meta name="robots" content="noindex, nofollow" />
      <h1 className="text-2xl font-semibold">Wipe all workspaces</h1>
      {done ? (
        <div className="mt-5 space-y-4">
          <p role="status">All workspaces and their stored content have been deleted. Existing workspace links no longer work.</p>
          <Link to="/" className={buttonVariants()}>Back to Threadmark</Link>
        </div>
      ) : (
        <form className="mt-5 space-y-5" onSubmit={submit}>
          <p className="text-muted-foreground">Permanently deletes every workspace, channel, message, installed agent, run, and stored attachment. This cannot be undone.</p>
          <p className="text-sm text-muted-foreground">Infrastructure, secrets, built-in agent templates, and backups are kept. Wait for agent runs and uploads to finish first.</p>
          <div className="space-y-2">
            <label htmlFor="admin-token" className="block text-sm font-medium">Admin reset token</label>
            <Input id="admin-token" type="password" autoComplete="off" autoCapitalize="none" spellCheck={false}
              value={token} onChange={event => setToken(event.target.value)} disabled={reset.isPending} required minLength={32} />
          </div>
          <div className="space-y-2">
            <label htmlFor="reset-confirmation" className="block text-sm font-medium">Type {confirmationText} to confirm</label>
            <Input id="reset-confirmation" autoComplete="off" spellCheck={false} value={confirmation}
              onChange={event => setConfirmation(event.target.value)} disabled={reset.isPending} required />
          </div>
          {reset.isError && <p role="alert" className="text-sm text-destructive">
            {reset.error instanceof ApiError && reset.error.status === 404
              ? 'Reset is disabled or the admin token is incorrect.' : reset.error.message}
          </p>}
          {reset.isPending && <p role="status" className="text-sm">Deleting stored content… Keep this page open.</p>}
          <Button type="submit" variant="destructive" className="min-h-11"
            disabled={confirmation !== confirmationText || token.length < 32 || reset.isPending}>
            {reset.isPending ? 'Wiping workspaces…' : 'Wipe all workspaces'}
          </Button>
        </form>
      )}
    </main>
  )
}
