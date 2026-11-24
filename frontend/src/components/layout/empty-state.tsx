import { cn } from '@/lib/utils'

export function EmptyState({ children, className }: {
  children: string
  className?: string
}) {
  return <p className={cn('text-sm text-muted-foreground', className)}>{children}</p>
}
