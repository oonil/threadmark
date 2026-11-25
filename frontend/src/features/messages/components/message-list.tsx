import { MessageSquareText } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { AgentInfo, Message } from '@/types/contract'
import { dayLabel } from '../lib/message-time'
import { MessageItem } from './message-item'

export function MessageList({ messages, empty, hint, agents, getThreadLink, workspaceKey, onDeleted }: {
  messages: Message[]
  empty: string
  hint?: string
  agents?: AgentInfo[]
  workspaceKey: string
  onDeleted?: (message: Message) => void
  getThreadLink?: (message: Message) => string
}) {
  const viewport = useRef<HTMLDivElement>(null)
  const lastMessage = messages.at(-1)?.id
  useEffect(() => {
    const element = viewport.current
    if (element) element.scrollTop = element.scrollHeight
  }, [lastMessage])

  return (
    <div ref={viewport} className="min-h-0 flex-1 overflow-auto px-3 py-2 md:px-5 md:py-3">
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
                {newDay && <div className="mt-2 mb-1 px-1 text-xs font-medium text-muted-foreground md:mt-4 md:mb-2 md:px-2">
                  {dayLabel(date)}
                </div>}
                <MessageItem message={message} group={group} agents={agents} threadLink={getThreadLink?.(message)} workspaceKey={workspaceKey} onDeleted={onDeleted} />
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
