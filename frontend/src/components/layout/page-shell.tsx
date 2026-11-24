import { Link } from 'react-router'
import { brand } from '@/app/brand'

export function PageShell({ title }: { title: string }) {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="text-3xl font-semibold">{title}</h1>
      <Link className="mt-4 inline-block underline" to="/">Back to {brand}</Link>
    </main>
  )
}
