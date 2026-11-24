import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function ErrorState({ children, className, onRetry, retrying }: {
  children: ReactNode
  className?: string
  onRetry?: () => void
  retrying?: boolean
}) {
  return (
    <div className={cn('space-y-3', className)}>
      <p role="alert" className="text-destructive">{children}</p>
      {onRetry && <Button onClick={onRetry} disabled={retrying}>Try again</Button>}
    </div>
  )
}
