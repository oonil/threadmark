import { MessageSquareText } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { AgentInfo, Message } from '@/types/contract'
import { dayLabel } from '../lib/message-time'
import { MessageItem } from './message-item'

export function MessageList({ messages, empty, hint, agents, getThreadLink }: {
  messages: Message[]
  empty: string
  hint?: string
  agents?: AgentInfo[]
  getThreadLink?: (message: Message) => string
}) {
  const viewport = useRef<HTMLDivElement>(null)
  const lastMessage = messages.at(-1)?.id
  useEffect(() => {
    const element = viewport.current
    if (element) element.scrollTop = element.scrollHeight
  }, [lastMessage])

  return (
    <div ref={viewport} className="min-h-0 flex-1 overflow-auto px-3 py-3 sm:px-5">
      {messages.length === 0 ? (
        <div className="grid h-full min-h-40 place-content-center gap-2 px-3 text-center">
          <MessageSquareText aria-hidden className="mx-auto size-6 text-muted-foreground" />
          <p className="font-semibold">{empty}</p>
          {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
        </div>
      ) : (
        <ol>
          {messages.map((message, index) => {
            const previous = messages[index - 1]
            const date = new Date(message.createdAt)
            const previousDate = previous && new Date(previous.createdAt)
            const newDay = !previousDate || date.toDateString() !== previousDate.toDateString()
            const group = !newDay && previous.author === message.author &&
              date.getTime() - previousDate.getTime() <= 5 * 60 * 1000
            return (
              <li key={message.id}>
                {newDay && <div className="my-3 flex items-center gap-3 text-xs font-medium text-muted-foreground">
                  <span className="h-px flex-1 bg-border" />
                  {dayLabel(date)}
                  <span className="h-px flex-1 bg-border" />
                </div>}
                <MessageItem message={message} group={group} agents={agents} threadLink={getThreadLink?.(message)} />
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
