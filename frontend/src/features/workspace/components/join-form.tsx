import { ArrowRight } from 'lucide-react'
import type { FormEvent } from 'react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useJoinWorkspace } from '../hooks/use-workspace'
import { parseWorkspace } from '../lib/extract-key'

export function JoinForm() {
  const [value, setValue] = useState('')
  const [invalid, setInvalid] = useState(false)
  const join = useJoinWorkspace()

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
