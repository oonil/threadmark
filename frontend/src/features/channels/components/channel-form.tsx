import type { FormEvent } from 'react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import type { Channel, ChannelInput } from '@/types/contract'

export function ChannelForm({ channel, pending, error, onSubmit }: {
  channel?: Channel
  pending: boolean
  error?: string
  onSubmit: (input: ChannelInput) => void
}) {
  const [name, setName] = useState(channel?.name ?? '')
  const [description, setDescription] = useState(channel?.description ?? '')

  function submit(event: FormEvent) {
    event.preventDefault()
    if (name.trim() && !pending) onSubmit({ name: name.trim(), description })
  }

  return (
    <form className="grid gap-3" onSubmit={submit}>
      <label htmlFor="channel-name" className="font-medium">Channel name</label>
      <Input id="channel-name" value={name} maxLength={40} onChange={(event) => setName(event.target.value)}
        disabled={pending} placeholder="e.g. reading-list" />
      <label htmlFor="channel-description" className="font-medium">
        Description <span className="font-normal text-muted-foreground">(optional)</span>
      </label>
      <Textarea id="channel-description" value={description} maxLength={200} rows={2}
        onChange={(event) => setDescription(event.target.value)} disabled={pending}
        placeholder="What is this channel for?" />
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <Button className="justify-self-end" type="submit" disabled={!name.trim() || pending}>
        {channel ? (pending ? 'Saving…' : 'Save changes') : (pending ? 'Creating…' : 'Create channel')}
      </Button>
    </form>
  )
}
