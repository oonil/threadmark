import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ArrowRight, Plane } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { workspaceQuery } from '@/hooks/workspace-queries'
import { createWorkspace } from '@/lib/api'
import { parseWorkspace, workspacePath } from '@/lib/paths'
import { getSavedWorkspace, saveWorkspace } from '@/lib/storage'

function JoinForm() {
  const [value, setValue] = useState('')
  const [invalid, setInvalid] = useState(false)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const join = useMutation({
    mutationFn: async ({ key, path }: { key: string; path: string }) => {
      await queryClient.fetchQuery(workspaceQuery(key))
      return { key, path }
    },
    onSuccess: ({ key, path }) => {
      saveWorkspace(key)
      void navigate(path)
    },
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    const target = parseWorkspace(value)
    setInvalid(!target)
    if (target) join.mutate(target)
  }

  return (
    <form onSubmit={submit} className="grid gap-3">
      <label htmlFor="workspace-link" className="text-sm font-medium">Workspace link or key</label>
      <Input id="workspace-link" value={value} onChange={(event) => {
        setValue(event.target.value)
        setInvalid(false)
        join.reset()
      }} placeholder="Paste a link or key" autoComplete="off" spellCheck={false} disabled={join.isPending} />
      {invalid && <p role="alert" className="text-sm text-destructive">Enter a valid workspace link or key.</p>}
      {join.isError && <p role="alert" className="text-sm text-destructive">{join.error.message}</p>}
      <Button type="submit" variant="outline" disabled={join.isPending || !value.trim()}>
        {join.isPending ? 'Opening…' : 'Join workspace'} <ArrowRight aria-hidden />
      </Button>
    </form>
  )
}

export function Landing({ joinOnly = false }: { joinOnly?: boolean }) {
  const navigate = useNavigate()
  const saved = getSavedWorkspace()
  const create = useMutation({
    mutationFn: createWorkspace,
    onSuccess: ({ key }) => {
      saveWorkspace(key)
      void navigate(workspacePath(key))
    },
  })

  return (
    <main className="grid min-h-dvh place-items-center bg-muted px-5 py-12">
      <div className="w-full max-w-md rounded-3xl border bg-background p-7 shadow-sm sm:p-10">
        <div className="mb-7 grid size-11 place-items-center rounded-xl bg-indigo-700 text-white">
          <Plane aria-hidden className="size-5" />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">{joinOnly ? 'Join a workspace' : 'Go Fly'}</h1>
        {!joinOnly && <>
          <p className="mt-2 text-sm text-muted-foreground">Save notes and links in channels, and keep follow-ups in threads.</p>
          <div className="my-6 grid gap-3">
            <Button onClick={() => create.mutate()} disabled={create.isPending}>
              {create.isPending ? 'Creating…' : 'Create workspace'}
            </Button>
            {create.isError && <p role="alert" className="text-sm text-destructive">{create.error.message}</p>}
            {saved && <Link to={workspacePath(saved)} className="text-center text-sm font-medium underline underline-offset-4">
              Continue to your workspace
            </Link>}
          </div>
        </>}
        <div className={joinOnly ? 'mt-6' : 'border-t pt-6'}><JoinForm /></div>
        {joinOnly && <Link to="/" className="mt-5 inline-block text-sm underline underline-offset-4">Back to Go Fly</Link>}
      </div>
    </main>
  )
}
