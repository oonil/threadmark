import { AlertCircle, Bot, Cpu } from 'lucide-react'
import Markdown from 'react-markdown'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import type { AgentReplyMeta, AgentRunStatus } from '@/types/contract'
import { RunStatus } from './run-status'

export type AgentMessageProps = {
  name: string
  time?: string
  runStatus?: AgentRunStatus
} & (
  | { state: 'pending' }
  | { state: 'error'; body: string }
  | { state: 'done'; body: string; meta?: AgentReplyMeta | null }
)

export function AgentMessage(props: AgentMessageProps) {
  return (
    <article className="flex min-w-0 gap-3 rounded-md px-2 py-1.5">
      <Avatar aria-hidden className="size-9 rounded-md after:rounded-md">
        <AvatarFallback className="rounded-md bg-accent text-accent-foreground"><Bot className="size-4" /></AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className="font-semibold">{props.name}</span>
          <Badge className="bg-accent text-accent-foreground">Agent</Badge>
          {props.time && <span className="text-xs text-muted-foreground">{props.time}</span>}
        </div>
        {props.state === 'pending' ? (
          <div className="space-y-2" role="status" aria-live="polite">
            {props.runStatus
              ? <RunStatus status={props.runStatus} />
              : <p className="text-sm text-pending">{props.name} is reading…</p>}
            <Skeleton className="h-2 w-4/5 bg-accent motion-reduce:animate-none" />
            <Skeleton className="h-2 w-3/5 bg-accent motion-reduce:animate-none" />
            <Skeleton className="h-2 w-2/5 bg-accent motion-reduce:animate-none" />
          </div>
        ) : props.state === 'error' ? (
          <div className="rounded-md bg-destructive/5 px-2.5 py-2 text-sm">
            <p className="flex items-center gap-2 text-destructive" role="alert">
              <AlertCircle aria-hidden className="size-4 shrink-0" />Agent run failed.
            </p>
            <details className="mt-1 pl-6 text-xs text-muted-foreground">
              <summary className="w-fit cursor-pointer">Details</summary>
              <p className="mt-1 wrap-anywhere">{props.body}</p>
            </details>
          </div>
        ) : (
          <>
            <div className="space-y-2 text-[15px] leading-6 wrap-anywhere [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_ol]:list-decimal [&_ol]:ps-5 [&_ul]:list-disc [&_ul]:ps-5">
              <Markdown skipHtml disallowedElements={['img']} components={{
                a: ({ href, children }) => (
                  <a href={href} className="text-link hover:underline" target="_blank" rel="noopener noreferrer">{children}</a>
                ),
              }}>{props.body}</Markdown>
            </div>
            {props.meta && <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground" title={props.meta.sprite}>
              <Cpu aria-hidden className="size-3.5 shrink-0" />
              Ran on a Sprite · {props.meta.model} · {(props.meta.durationMs / 1000).toFixed(1)}s
            </p>}
          </>
        )}
      </div>
    </article>
  )
}
