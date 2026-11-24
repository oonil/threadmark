import { useQuery } from '@tanstack/react-query'
import { getHealth } from '../lib/api'

export function Landing() {
  const health = useQuery({ queryKey: ['health'], queryFn: getHealth, retry: false })
  const status = health.isPending ? 'checking…' : health.data?.ok ? 'ok' : 'unavailable'

  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="text-3xl font-semibold">Go Fly</h1>
      <p className="mt-4 text-muted-foreground" role="status">Backend: {status}</p>
    </main>
  )
}
