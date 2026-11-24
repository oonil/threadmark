import type { ReactNode } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export function LoadingState({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div role="status" className={cn('space-y-4', className)}>
      <span className="sr-only">{children}</span>
      {[0, 1, 2].map((row) => (
        <div aria-hidden key={row} className="flex gap-3">
          <Skeleton className="size-9 shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-2.5 w-24" />
            <Skeleton className="h-3 w-3/4" />
          </div>
        </div>
      ))}
    </div>
  )
}
