import { Bot, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useOutletContext, useParams } from 'react-router'
import { brand } from '@/app/brand'
import { Badge } from '@/components/ui/badge'
import { NotFoundPage } from '@/pages/not-found-page'
import type { AgentInfo } from '@/types/contract'
import { MentionChip } from '../components/mention-chip'
import { useAgentPrompt } from '../hooks/use-agent-library'

export function AgentPage() {
  const { key, agentName } = useParams()
  const { agents } = useOutletContext<{ agents: AgentInfo[] }>()
  const agent = agents.find(({ name }) => name === agentName)
  if (!agent || !key) return <NotFoundPage title="Agent not found" />

  return (
    <main className="min-h-0 min-w-0 flex-1 overflow-auto px-4 py-5 md:px-8 md:py-7">
      <title>{`@${agent.name} · ${brand}`}</title>
      <div className="mx-auto max-w-3xl space-y-7">
        <header className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
            <Bot aria-hidden className="size-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="text-xl font-semibold">{agent.displayName}</h1>
              <Badge variant="outline">{agent.available === false ? 'Unavailable' : 'Available'}</Badge>
              {agent.mode === 'pi' && <Badge variant="outline">Pi</Badge>}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{agent.description}</p>
          </div>
        </header>

        <BasePrompt key={`${key}/${agent.name}`} workspaceKey={key} name={agent.name} />

        <section className="space-y-2">
          <h2 className="font-semibold">How to use it</h2>
          <p>Mention <MentionChip name={agent.name} /> in a channel message or thread reply. The answer appears in the thread.</p>
          <p className="break-words rounded-md bg-muted px-3 py-2 text-sm">{'@' + agent.name} test this thread</p>
          <p className="text-sm text-muted-foreground">Follow its progress in the thread or in Notifications.</p>
        </section>

        {agent.settings && <section className="space-y-2">
          <h2 className="font-semibold">Answer settings</h2>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
            <dt>Answer scope</dt><dd className="capitalize">{agent.settings.answerMode}</dd>
            <dt>Max output tokens</dt><dd>{agent.settings.maxOutputTokens}</dd>
            <dt>Max reply words</dt><dd>{agent.settings.maxReplyWords ?? 'No word cap'}</dd>
            <dt>Temperature</dt><dd>{agent.settings.temperature ?? 'Provider default'}</dd>
          </dl>
        </section>}
        {agent.name === 'mock' && <section className="space-y-2">
          <h2 className="font-semibold">What Mock does</h2>
          <p className="text-sm text-muted-foreground">
            Mock sends a short test request through Pi on a private Fly Sprite using the configured model.
          </p>
          {agent.available === false && <p className="text-sm text-muted-foreground">Mock needs a configured Fly Sprites token before it can run.</p>}
        </section>}
        {agent.mode === 'pi' && <section className="space-y-2">
          <h2 className="font-semibold">How it runs</h2>
          <p className="text-sm text-muted-foreground">Pi runs on this workspace’s Fly Sprite. It can read the thread and list its saved URLs using the configured OpenAI model.</p>
          {agent.available === false && <p className="text-sm text-muted-foreground">Pi needs a configured Fly OpenAI connector and model before it can run.</p>}
        </section>}
      </div>
    </main>
  )
}

function BasePrompt({ workspaceKey, name }: { workspaceKey: string; name: string }) {
  const [open, setOpen] = useState(false)
  const prompt = useAgentPrompt(workspaceKey, name, open)

  return (
    <details className="group" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="flex w-fit cursor-pointer list-none items-center gap-2 rounded-sm font-semibold [&::-webkit-details-marker]:hidden">
        <ChevronRight aria-hidden className="size-4 group-open:rotate-90" />
        Base prompt
      </summary>
      {open && <div className="mt-2 text-sm">
        {prompt.isPending && <p role="status" className="text-muted-foreground">Loading base prompt…</p>}
        {prompt.isError && <p role="alert">
          Could not load the base prompt. <button className="underline" onClick={() => void prompt.refetch()}>Retry</button>
        </p>}
        {prompt.data && <p className="rounded-md bg-muted px-3 py-2 whitespace-pre-wrap [overflow-wrap:anywhere]">{prompt.data.basePrompt}</p>}
      </div>}
    </details>
  )
}
