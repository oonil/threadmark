import { Hash, Plane } from 'lucide-react'
import { brand } from '@/app/brand'
import { AgentMessage } from '@/features/agents'
import { MessageItem } from '@/features/messages'
import { sampleAgentReply, sampleAgents, sampleLink } from '../fixtures'

export function LandingPreview() {
  return (
    <section aria-label="Sample workspace" className="mt-10 overflow-hidden rounded-xl border bg-background">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted px-4 py-2 text-xs">
        <span className="font-medium">{brand} workspace</span>
        <span className="text-muted-foreground">Sample agent reply</span>
      </div>
      <div className="grid text-left sm:grid-cols-[11rem_minmax(0,1fr)]">
        <aside className="hidden bg-sidebar p-4 text-sidebar-foreground sm:block">
          <span className="flex items-center gap-2 font-semibold text-white"><Plane aria-hidden className="size-4 -rotate-12" />{brand}</span>
          <p className="mt-5 text-xs font-medium">Channels</p>
          <p className="mt-2 flex items-center gap-1 rounded-md bg-sidebar-primary px-2 py-1.5 text-sm font-medium text-sidebar-primary-foreground">
            <Hash aria-hidden className="size-3.5" />reading-list
          </p>
        </aside>
        <div className="min-w-0 p-3 sm:p-5">
          <h2 className="mb-2 border-b px-2 pb-2 text-sm font-semibold">#reading-list</h2>
          <MessageItem message={sampleLink} agents={sampleAgents} />
          <div className="mt-2 border-t pt-2"><AgentMessage {...sampleAgentReply} /></div>
        </div>
      </div>
    </section>
  )
}
