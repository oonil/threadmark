import { ArrowUpRight } from 'lucide-react'

export function LinkUnfurl({ url }: { url: URL }) {
  return (
    <a href={url.href} target="_blank" rel="noopener noreferrer"
      className="mt-2 flex max-w-xl items-center gap-3 rounded-r-md border-l-[3px] bg-muted px-3 py-2 hover:bg-accent/60">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-medium text-muted-foreground">{url.hostname}</span>
        <span className="block truncate text-sm text-link">{url.href}</span>
      </span>
      <ArrowUpRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
    </a>
  )
}
