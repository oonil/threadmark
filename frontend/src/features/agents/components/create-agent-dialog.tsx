import { Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { agentPath } from '@/app/paths'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import type { AgentSettings } from '@/types/contract'
import { useCreateAgent } from '../hooks/use-agent-library'

export function CreateAgentDialog({ workspaceKey }: { workspaceKey: string }) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button className="min-h-11" />}><Plus aria-hidden />Create agent</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-auto">
        <DialogHeader>
          <DialogTitle>Create agent</DialogTitle>
          <DialogDescription>Give your Pi agent a name and instructions for thread tasks.</DialogDescription>
        </DialogHeader>
        {open && <CreateAgentForm workspaceKey={workspaceKey} onClose={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function CreateAgentForm({ workspaceKey, onClose }: { workspaceKey: string; onClose: () => void }) {
  const navigate = useNavigate()
  const create = useCreateAgent(workspaceKey, (agent) => {
    onClose()
    void navigate(agentPath(workspaceKey, agent.name))
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (create.isPending) return
    const fields = new FormData(event.currentTarget)
    const optionalNumber = (name: string) => {
      const value = fields.get(name)
      return value === null || value === '' ? null : Number(value)
    }
    const settings: AgentSettings = {
      answerMode: fields.get('answerMode') === 'strict' ? 'strict' : 'open',
      maxOutputTokens: optionalNumber('maxOutputTokens') ?? 512,
      maxReplyWords: optionalNumber('maxReplyWords'),
      temperature: optionalNumber('temperature'),
    }
    create.mutate({ name: String(fields.get('name')), displayName: String(fields.get('displayName')),
      description: String(fields.get('description')), basePrompt: String(fields.get('basePrompt')), settings })
  }

  return (
    <form className="grid gap-3" onSubmit={submit}>
      <label className="grid gap-1.5 font-medium">Mention name
        <Input name="name" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={40} required placeholder="e.g. note-helper" autoCapitalize="none" />
      </label>
      <label className="grid gap-1.5 font-medium">Display name
        <Input name="displayName" maxLength={80} required placeholder="e.g. Note Helper" />
      </label>
      <label className="grid gap-1.5 font-medium">Description
        <Input name="description" maxLength={200} required placeholder="What does this agent do?" />
      </label>
      <label className="grid gap-1.5 font-medium">Base prompt
        <Textarea name="basePrompt" rows={3} maxLength={2000} required placeholder="e.g. Summarize the thread and list unresolved questions." />
      </label>
      <details className="rounded-md bg-muted px-3 py-2">
        <summary className="cursor-pointer font-medium">Advanced settings</summary>
        <div className="mt-3 grid gap-3">
          <div className="grid gap-1.5">
            <label htmlFor="agent-answer-scope" className="font-medium">Answer scope</label>
            <select id="agent-answer-scope" name="answerMode" defaultValue="open" aria-describedby="agent-answer-scope-hint"
              className="h-10 w-full rounded-md border bg-background px-3">
              <option value="open">Open</option>
              <option value="strict">Strict</option>
            </select>
            <p id="agent-answer-scope-hint" className="text-xs text-muted-foreground">Strict follows the duties in the base prompt. Open allows flexible requests about saved content.</p>
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="agent-output-tokens" className="font-medium">Max output tokens</label>
            <Input id="agent-output-tokens" name="maxOutputTokens" type="number" min={64} max={2048} step={1}
              defaultValue={512} required aria-describedby="agent-output-tokens-hint" />
            <p id="agent-output-tokens-hint" className="text-xs text-muted-foreground">Limit per model call.</p>
          </div>
          <label className="grid gap-1.5 font-medium">Max reply words
            <Input name="maxReplyWords" type="number" min={10} max={500} step={1} placeholder="No word cap" />
          </label>
          <label className="grid gap-1.5 font-medium">Temperature
            <Input name="temperature" type="number" min={0} max={2} step="any" placeholder="Provider default" />
          </label>
        </div>
      </details>
      {create.isError && <p role="alert" className="text-sm text-destructive">{create.error.message}</p>}
      <Button type="submit" disabled={create.isPending} className="min-h-11 justify-self-end">
        {create.isPending ? 'Creating…' : 'Create agent'}
      </Button>
    </form>
  )
}
