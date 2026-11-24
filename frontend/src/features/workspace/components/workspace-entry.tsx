import { Plane } from 'lucide-react'
import type { ReactNode } from 'react'

export function WorkspaceEntry({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-muted px-5 py-12">
      <div className="w-full max-w-md rounded-3xl border bg-background p-7 shadow-sm sm:p-10">
        <div className="mb-7 grid size-11 place-items-center rounded-xl bg-brand text-brand-foreground">
          <Plane aria-hidden className="size-5" />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {children}
      </div>
    </main>
  )
}
