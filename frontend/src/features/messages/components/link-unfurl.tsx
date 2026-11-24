import { ArrowUpRight } from 'lucide-react'

export function LinkUnfurl({ url }: { url: URL }) {
  return (
    <a href={url.href} target="_blank" rel="noopener noreferrer"
      className="mt-1 flex max-w-xl items-center gap-2 rounded-md bg-muted px-2.5 py-1.5 hover:bg-accent/60 md:mt-2 md:gap-3 md:px-3 md:py-2">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-medium text-muted-foreground">{url.hostname}</span>
        <span className="block truncate text-sm text-link">{url.href}</span>
      </span>
      <ArrowUpRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
    </a>
  )
}
