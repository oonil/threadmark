import { Bot } from 'lucide-react'
import { useOutletContext, useParams } from 'react-router'
import { brand } from '@/app/brand'
import { Badge } from '@/components/ui/badge'
import { NotFoundPage } from '@/pages/not-found-page'
import type { AgentInfo } from '@/types/contract'
import { MentionChip } from '../components/mention-chip'

export function AgentPage() {
  const { agentName } = useParams()
  const { agents } = useOutletContext<{ agents: AgentInfo[] }>()
  const agent = agents.find(({ name }) => name === agentName)
  if (!agent) return <NotFoundPage title="Agent not found" />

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

        <section className="space-y-2">
          <h2 className="font-semibold">How to use it</h2>
          <p>Open a message’s thread and mention <MentionChip name={agent.name} /> in your reply.</p>
          <p className="break-words rounded-md bg-muted px-3 py-2 text-sm">{'@' + agent.name} test this thread</p>
          <p className="text-sm text-muted-foreground">Follow its progress in the thread or in Notifications.</p>
        </section>

        {agent.name === 'mock' && <section className="space-y-2">
          <h2 className="font-semibold">What Mock does</h2>
          <p className="text-sm text-muted-foreground">
            Mock uses the opening message, recent human replies, and your request to generate a mock response on a private Fly Sprite.
            It uses the text you provide. Link fetching and model calls are planned for a later release.
          </p>
          {agent.available === false && <p className="text-sm text-muted-foreground">Mock needs a configured Fly Sprites token before it can run.</p>}
        </section>}
        {agent.mode === 'pi' && <section className="space-y-2">
          <h2 className="font-semibold">How it runs</h2>
          <p className="text-sm text-muted-foreground">Pi runs on this workspace’s Fly Sprite. It can read the thread and list its saved URLs using the configured OpenRouter model.</p>
          {agent.available === false && <p className="text-sm text-muted-foreground">Pi needs a configured Fly OpenRouter connector and model before it can run.</p>}
        </section>}
      </div>
    </main>
  )
}
