import { useState } from 'react'
import { Link } from 'react-router'
import { brand } from '@/app/brand'
import { AgentMessage } from '@/features/agents'
import { ComposerField } from '@/features/messages'
import { sampleAgentReply } from '@/features/workspace'

const previewAgents = [
  { name: 'reader', description: 'Summarizes a saved link or note' },
  { name: 'organizer', description: 'Groups reading notes into topics' },
]

export function PreviewPage() {
  const [lastDraft, setLastDraft] = useState('')

  return (
    <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-12">
      <title>{`Agent preview · ${brand}`}</title>
      <Link to="/" className="text-sm font-medium text-link hover:underline">Back to {brand}</Link>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">Agent card preview</h1>
      <p className="mt-2 text-muted-foreground">Sample reply states and a local composer.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <section aria-label="Pending sample" className="rounded-lg border p-3">
          <h2 className="mb-2 px-2 text-sm font-semibold">Pending</h2>
          <AgentMessage name="reader" state="pending" />
        </section>
        <section aria-label="Completed sample" className="rounded-lg border p-3">
          <h2 className="mb-2 px-2 text-sm font-semibold">Done</h2>
          <AgentMessage {...sampleAgentReply} />
        </section>
        <section aria-label="Error sample" className="rounded-lg border p-3">
          <h2 className="mb-2 px-2 text-sm font-semibold">Error</h2>
          <AgentMessage name="reader" state="error" body="Couldn’t read this link. Check the URL and try again." />
        </section>
      </div>
      <section className="mt-6 max-w-lg rounded-lg border p-3">
        <h2 className="px-3 text-sm font-semibold">Try a mention</h2>
        <p className="mt-1 px-3 text-xs text-muted-foreground">Type @ or open the agent list. Messages here stay in this preview.</p>
        <ComposerField channelName="preview" agents={previewAgents} onSend={(body, clear) => { setLastDraft(body); clear() }} />
        {lastDraft && <p role="status" className="px-3 text-sm wrap-anywhere">Preview draft: {lastDraft}</p>}
      </section>
    </main>
  )
}
