import { Send } from 'lucide-react'
import type { FormEvent, KeyboardEvent, ReactNode } from 'react'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { MentionPicker } from '@/features/agents'
import { cn } from '@/lib/utils'
import type { AgentInfo } from '@/types/contract'
import { installedMentionCount, isAgentMention, splitMessageTokens } from '../lib/message-tokens'

const composerText = 'px-3 py-2 text-base leading-6 md:text-sm md:leading-5'

function findMention(body: string, cursor: number) {
  const match = /(?:^|\s)@([\w-]*)$/.exec(body.slice(0, cursor))
  return match ? { query: match[1], start: cursor - match[1].length - 1 } : null
}

export function ComposerField({ agents = [], channelName, reply = false, pending = false, error, onSend, hasAttachments, attachmentPicker, attachmentPreview }: {
  agents?: AgentInfo[]
  channelName?: string
  reply?: boolean
  pending?: boolean
  error?: string
  hasAttachments?: boolean
  attachmentPicker?: ReactNode
  attachmentPreview?: ReactNode
  onSend: (body: string, clear: () => void) => void
}) {
  const [body, setBody] = useState('')
  const [cursor, setCursor] = useState(0)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [active, setActive] = useState(0)
  const input = useRef<HTMLTextAreaElement>(null)
  const highlights = useRef<HTMLDivElement>(null)
  const optionList = useRef<HTMLDivElement | null>(null)
  const setList = useCallback((list: HTMLDivElement | null) => { optionList.current = list }, [])
  const typedMention = findMention(body, cursor)
  const matching = agents.filter(({ name }) => name.toLowerCase().startsWith(typedMention?.query.toLowerCase() ?? ''))
  const isOpen = agents.length > 0 && pickerOpen
  const selectedIndex = matching.length ? Math.min(active, matching.length - 1) : 0
  const quickAgents = reply ? agents.filter(({ available }) => available !== false).slice(0, 3) : []
  const label = reply ? 'Reply' : 'Message'
  const tooManyAgents = installedMentionCount(body, agents) > 1
  const canSend = (Boolean(body.trim()) || hasAttachments) && !pending && !tooManyAgents
  const tokens = splitMessageTokens(body)
  const hasHighlight = tokens.some((token, index) => index % 2 === 1 && isAgentMention(token, agents))

  const syncHighlightScroll = useCallback(() => {
    if (highlights.current && input.current) highlights.current.scrollTop = input.current.scrollTop
  }, [])
  useLayoutEffect(syncHighlightScroll, [body, syncHighlightScroll])

  function insertMention(name: string, replaceQuery: boolean) {
    const field = input.current
    if (!field) return
    const current = field.value
    const start = field.selectionStart
    const query = replaceQuery ? findMention(current, start) : null
    const prefix = query ? '' : start && !/\s/.test(current[start - 1]) ? ' ' : ''
    const replacement = `${prefix}@${name} `
    const from = query?.start ?? start
    const end = query ? start : field.selectionEnd
    setBody(current.slice(0, from) + replacement + current.slice(end))
    setCursor(from + replacement.length)
    setPickerOpen(false)
    requestAnimationFrame(() => {
      field.focus()
      field.setSelectionRange(from + replacement.length, from + replacement.length)
    })
  }

  useLayoutEffect(() => {
    const field = input.current
    const list = optionList.current
    const activeOption = list?.querySelectorAll('[role="option"]')[selectedIndex]
    if (isOpen && list?.id) field?.setAttribute('aria-controls', list.id)
    else field?.removeAttribute('aria-controls')
    if (isOpen && activeOption?.id) field?.setAttribute('aria-activedescendant', activeOption.id)
    else field?.removeAttribute('aria-activedescendant')
  }, [isOpen, selectedIndex, matching.length])

  function send(event: FormEvent) {
    event.preventDefault()
    if (!canSend) return
    setPickerOpen(false)
    onSend(body, () => { setBody(''); setCursor(0) })
  }

  function handlePickerKeys(event: KeyboardEvent) {
    if (isOpen && event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      setPickerOpen(false)
      return true
    }
    if (isOpen && matching.length > 0 && ['ArrowUp', 'ArrowDown', 'Enter'].includes(event.key) && !event.shiftKey) {
      event.preventDefault()
      if (event.key === 'Enter') insertMention(matching[selectedIndex].name, true)
      else setActive((selectedIndex + (event.key === 'ArrowDown' ? 1 : matching.length - 1)) % matching.length)
      return true
    }
    return false
  }

  function handleKeys(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229 || handlePickerKeys(event)) return
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      send(event)
    }
  }

  return (
    <form onSubmit={send} className="shrink-0 bg-background p-3 pt-2 sm:px-5">
      {quickAgents.length > 0 && <div className="mb-1.5 flex flex-wrap gap-1">
        {quickAgents.map(({ name }) => (
          <Button key={name} type="button" variant="ghost" size="sm" disabled={pending}
            className="rounded-full bg-accent px-2 text-xs text-accent-foreground max-md:min-h-11"
            onClick={() => insertMention(name, true)}>
            @{name}
          </Button>
        ))}
      </div>}
      <div className="rounded-lg border focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/40">
        <div className="relative">
          {hasHighlight && (
            <div ref={highlights} aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden whitespace-pre-wrap wrap-break-word text-transparent [scrollbar-gutter:stable]', composerText)}>
              {tokens.map((token, index) => index % 2 === 1 && isAgentMention(token, agents)
                ? <span key={index} className="rounded bg-accent">{token}</span>
                : token)}
              {body.endsWith('\n') && '\u200b'}
            </div>
          )}
          <Textarea ref={input} rows={2} aria-label={label} aria-autocomplete={agents.length ? 'list' : undefined}
            aria-expanded={agents.length ? isOpen : undefined}
            placeholder={reply ? 'Reply…' : channelName ? `Message #${channelName}` : 'Write a message or paste a link…'}
            className={cn('relative field-sizing-content block max-h-40 min-h-14 w-full resize-none rounded-none border-0 bg-transparent [scrollbar-gutter:stable] focus-visible:ring-0!', composerText)}
            value={body} maxLength={8000} disabled={pending} onKeyDown={handleKeys} onScroll={syncHighlightScroll}
            onBlur={(event) => {
              if (!event.relatedTarget || !event.relatedTarget.closest('[data-slot="popover-trigger"], [data-slot="popover-content"]')) setPickerOpen(false)
            }}
            onChange={(event) => {
              const { value, selectionStart } = event.target
              setBody(value)
              setCursor(selectionStart)
              setActive(0)
              setPickerOpen(Boolean(findMention(value, selectionStart)))
            }} />
        </div>
        {attachmentPreview}
        <div className="flex min-h-10 items-center justify-between gap-2 rounded-b-lg bg-muted px-2 py-1">
          <div className="flex items-center">{attachmentPicker}{agents.length > 0 && <MentionPicker agents={matching} open={isOpen} active={selectedIndex}
            onListRef={setList} onActiveChange={setActive} onKeys={handlePickerKeys} onOpenChange={(open) => {
              setPickerOpen(open)
              setActive(0)
            }} onChoose={(name) => insertMention(name, true)} />}</div>
          <Button type="submit" size="icon-sm" aria-label={reply ? 'Send reply' : 'Send message'}
            className={cn('size-8 max-md:size-11', !canSend && 'bg-secondary text-muted-foreground opacity-100!')} disabled={!canSend}>
            <Send aria-hidden className="size-4" />
          </Button>
        </div>
      </div>
      <p className="mt-1 hidden text-right text-xs text-muted-foreground md:block">
        Enter to send · Shift+Enter for a new line
      </p>
      {tooManyAgents && <p role="alert" className="mt-2 text-sm text-destructive">Mention only one installed agent per message.</p>}
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    </form>
  )
}
