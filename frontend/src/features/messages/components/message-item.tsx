import { MessageCircle } from 'lucide-react'
import { Link } from 'react-router'
import type { Message } from '@/types/contract'

const urlPattern = /(https?:\/\/[^\s<>"']+)/gi
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function linkify(body: string) {
  return body.split(urlPattern).map((part, index) => {
    if (index % 2 === 0) return part
    const url = part.replace(/[.,!?;:]+$/, '')
    try {
      const href = new URL(url)
      return (
        <span key={index}>
          <a href={href.href} target="_blank" rel="noopener noreferrer"
            className="text-brand underline underline-offset-2">{url}</a>
          {part.slice(url.length)}
        </span>
      )
    } catch {
      return part
    }
  })
}

export function MessageItem({ message, threadLink }: { message: Message; threadLink?: string }) {
  return (
    <article className="flex gap-3">
      <div aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-xs font-semibold text-brand-soft-foreground">
        Y
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-sm font-semibold">You</span>
          <time dateTime={message.createdAt} className="text-xs text-muted-foreground">
            {dateFormat.format(new Date(message.createdAt))}
          </time>
        </div>
        <p className="mt-1 text-sm leading-6 wrap-anywhere whitespace-pre-wrap">{linkify(message.body)}</p>
        {threadLink && <Link to={threadLink} className="mt-2 inline-flex items-center gap-1.5 rounded text-xs font-semibold text-brand hover:underline">
          <MessageCircle aria-hidden className="size-3.5" />
          {message.replyCount === 0 ? 'Reply in thread' : `${message.replyCount} ${message.replyCount === 1 ? 'reply' : 'replies'}`}
        </Link>}
      </div>
    </article>
  )
}
