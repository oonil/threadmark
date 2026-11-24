export function LoadingState({ children, className }: {
  children: string
  className?: string
}) {
  return <p className={className} role="status">{children}</p>
}
