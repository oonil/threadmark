import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { brand } from '@/app/brand'

export function WorkspaceEntry({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-muted px-5 py-12">
      <title>{`${title} · ${brand}`}</title>
      <div className="w-full max-w-md rounded-xl border bg-background p-6 sm:p-8">
        <Link to="/" className="text-sm font-semibold text-link hover:underline">{brand}</Link>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">{title}</h1>
        {children}
      </div>
    </main>
  )
}
