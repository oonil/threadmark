import { useEffect, useRef } from 'react'
import { EmptyState } from '@/components/layout/empty-state'
import type { Message } from '@/types/contract'
import { MessageItem } from './message-item'

export function MessageList({ messages, empty, getThreadLink }: {
  messages: Message[]
  empty: string
  getThreadLink?: (message: Message) => string
}) {
  const viewport = useRef<HTMLDivElement>(null)
  const lastMessage = messages.at(-1)?.id
  useEffect(() => {
    const element = viewport.current
    if (element) element.scrollTop = element.scrollHeight
  }, [lastMessage])

  return (
    <div ref={viewport} className="min-h-0 flex-1 overflow-auto p-4 sm:p-6">
      {messages.length === 0
        ? <EmptyState>{empty}</EmptyState>
        : <ol className="space-y-5">
            {messages.map((message) => <li key={message.id}>
              <MessageItem message={message} threadLink={getThreadLink?.(message)} />
            </li>)}
          </ol>}
    </div>
  )
}
