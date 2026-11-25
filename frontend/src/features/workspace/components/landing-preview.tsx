import { Hash } from 'lucide-react'
import { brand } from '@/app/brand'
import { AgentMessage } from '@/features/agents'
import { MessageItem } from '@/features/messages'
import { sampleAgentReply, sampleAgents, sampleLink, sampleRequest } from '../fixtures'

export function LandingPreview() {
  return (
    <section aria-label="Example thread" className="mt-10 overflow-hidden rounded-xl border bg-background">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-muted px-4 py-2 text-xs">
        <span className="font-medium">Example thread</span>
      </div>
      <div className="grid text-left sm:grid-cols-[11rem_minmax(0,1fr)]">
        <aside className="hidden bg-sidebar p-4 text-sidebar-foreground sm:block">
          <span className="flex items-center gap-2 font-semibold text-white"><img src="/favicon.svg" alt="" className="size-6" />{brand}</span>
          <p className="mt-5 text-xs font-medium">Channels</p>
          <p className="mt-2 flex items-center gap-1 rounded-md bg-sidebar-primary px-2 py-1.5 text-sm font-medium text-sidebar-primary-foreground">
            <Hash aria-hidden className="size-3.5" />reading-list
          </p>
        </aside>
        <div className="min-w-0 p-3 sm:p-5">
          <h2 className="mb-2 px-2 text-sm font-semibold">#reading-list</h2>
          <MessageItem message={sampleLink} agents={sampleAgents} />
          <div className="mt-3 rounded-lg bg-muted/60 p-2">
            <MessageItem message={sampleRequest} agents={sampleAgents} />
            <AgentMessage {...sampleAgentReply} />
          </div>
        </div>
      </div>
    </section>
  )
}
