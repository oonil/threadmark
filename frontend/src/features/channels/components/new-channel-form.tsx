import type { FormEvent } from 'react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Channel } from '@/types/contract'
import { useCreateChannel } from '../hooks/use-channels'

export function NewChannelForm({ workspaceKey, onCreated }: {
  workspaceKey: string
  onCreated: (channel: Channel) => void
}) {
  const [name, setName] = useState('')
  const create = useCreateChannel(workspaceKey, onCreated)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (name.trim() && !create.isPending) create.mutate(name.trim())
  }

  return (
    <form className="grid gap-3" onSubmit={submit}>
      <label htmlFor="channel-name" className="font-medium">Channel name</label>
      <Input id="channel-name" value={name} maxLength={40} onChange={(event) => setName(event.target.value)}
        disabled={create.isPending} placeholder="e.g. reading-list" />
      {create.isError && <p role="alert" className="text-destructive">{create.error.message}</p>}
      <Button className=" justify-self-end" type="submit" disabled={!name.trim() || create.isPending}>
        {create.isPending ? 'Creating…' : 'Create channel'}
      </Button>
    </form>
  )
}
