import { ChevronDown, Copy, ExternalLink, Plane } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { brand } from '@/app/brand'
import { workspacePath } from '@/app/paths'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

export function WorkspaceMenu({ workspaceKey, onSelect }: { workspaceKey: string; onSelect: () => void }) {
  const route = workspacePath(workspaceKey)
  const [copyStatus, setCopyStatus] = useState('')

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(new URL(route, window.location.origin).href)
      setCopyStatus('Workspace link copied.')
    } catch {
      setCopyStatus('Could not copy the workspace link.')
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className="flex min-h-11 min-w-0 items-center gap-2 rounded-md px-2 text-lg font-semibold text-white hover:bg-sidebar-accent">
          <span className="grid size-7 shrink-0 place-items-center rounded-md bg-white/12">
            <Plane aria-hidden className="size-4 -rotate-12" />
          </span>
          <span className="truncate">{brand}</span>
          <ChevronDown aria-hidden className="size-4 shrink-0 opacity-80" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-52" align="start">
          <DropdownMenuItem render={<Link to={`${route}/share`} onClick={onSelect} />}>
            <ExternalLink aria-hidden />Open on another device
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => void copyLink()}><Copy aria-hidden />Copy link</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <span role="status" className="sr-only">{copyStatus}</span>
    </>
  )
}
