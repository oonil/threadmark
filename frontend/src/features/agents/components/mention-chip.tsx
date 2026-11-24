export function MentionChip({ name }: { name: string }) {
  return <span className="rounded bg-accent px-1 py-px font-medium text-accent-foreground">@{name}</span>
}
