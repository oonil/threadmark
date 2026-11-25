import type { KeyboardEvent } from 'react'
import { AtSign, Bot } from 'lucide-react'
import { Command, CommandItem, CommandList } from '@/components/ui/command'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { AgentInfo } from '@/types/contract'

export function MentionPicker({ agents, open, active, onListRef, onKeys, onActiveChange, onOpenChange, onChoose }: {
  agents: AgentInfo[]
  open: boolean
  active: number
  onListRef: (list: HTMLDivElement | null) => void
  onKeys: (event: KeyboardEvent<HTMLButtonElement>) => void
  onActiveChange: (index: number) => void
  onOpenChange: (open: boolean) => void
  onChoose: (name: string) => void
}) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger render={<Button type="button" variant="ghost" size="icon-sm" aria-label="Mention an agent"
        className="size-8 max-md:size-11" onKeyDown={onKeys} />}>
        <AtSign aria-hidden className="size-4" />
      </PopoverTrigger>
      <PopoverContent side="top" align="start" className="max-w-[calc(100vw-2rem)] gap-1 border p-1 shadow-sm"
        initialFocus={false} finalFocus={false}>
        <Command shouldFilter={false} label="Agents" value={agents[active]?.name ?? ''}
          onValueChange={(name) => {
            const index = agents.findIndex((agent) => agent.name === name)
            if (index !== -1) onActiveChange(index)
          }}>
          {agents.length === 0 && <p className="px-2 py-1 text-xs text-muted-foreground">No matching agents.</p>}
          <CommandList label="Agents" ref={onListRef}>
            {agents.map(({ name, displayName, description, available }) => (
              <CommandItem value={name} key={name} className="min-h-11 rounded-md hover:bg-muted"
                onPointerDown={(event) => event.preventDefault()} onSelect={() => onChoose(name)}>
                <span className="grid size-7 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
                  <Bot aria-hidden className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-medium">{displayName} <span className="text-xs text-muted-foreground">@{name}</span></span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {available === false ? 'Unavailable until Sprites is configured' : description}
                  </span>
                </span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
