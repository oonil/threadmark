import { ArrowUpRight } from 'lucide-react'

export function LinkUnfurl({ url }: { url: URL }) {
  return (
    <a href={url.href} target="_blank" rel="noopener noreferrer"
      className="mt-1 flex max-w-xl items-center gap-2 rounded-md bg-muted px-2.5 py-1.5 hover:bg-accent/60 md:gap-3 md:px-3">
      <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded bg-accent text-xs font-semibold text-accent-foreground">
        {url.hostname.replace(/^www\./, '')[0]?.toUpperCase()}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold text-muted-foreground">{url.hostname}</span>
        <span className="block truncate text-sm text-link">{url.pathname}{url.search}{url.hash}</span>
      </span>
      <ArrowUpRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
    </a>
  )
}
