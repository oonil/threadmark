import { Plane } from 'lucide-react'
import { Link } from 'react-router'
import { brand } from '@/app/brand'
import { workspacePath } from '@/app/paths'
import { Button } from '@/components/ui/button'
import { JoinForm } from '../components/join-form'
import { LandingPreview } from '../components/landing-preview'
import { useCreateWorkspace } from '../hooks/use-workspace'
import { getSavedWorkspace } from '../lib/saved-key'

export function LandingPage() {
  const saved = getSavedWorkspace()
  const create = useCreateWorkspace()

  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <span className="grid size-7 place-items-center rounded-md bg-sidebar text-white"><Plane aria-hidden className="size-4 -rotate-12" /></span>
            {brand}
          </Link>
          <Link to="/join" className="rounded-md px-3 py-2 text-sm font-medium hover:bg-muted max-md:grid max-md:min-h-11 max-md:place-items-center">Join</Link>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-5 py-12 text-center sm:py-16">
        <section aria-labelledby="landing-title" className="mx-auto max-w-2xl">
          <h1 id="landing-title" className="text-4xl leading-tight font-bold tracking-tight sm:text-5xl">Save links and notes.</h1>
          <p className="mx-auto mt-4 max-w-lg text-lg text-muted-foreground">
            Keep everything in channels and pick up the conversation where you left it.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button className="max-md:min-h-11" onClick={() => create.mutate()} disabled={create.isPending}>
              {create.isPending ? 'Creating…' : 'Create workspace'}
            </Button>
            {saved && <Link to={workspacePath(saved)} className="rounded-md px-2 py-2 text-sm font-medium text-link hover:underline">
              Continue to your workspace
            </Link>}
          </div>
          {create.isError && <p role="alert" className="mt-3 text-sm text-destructive">{create.error.message}</p>}
          <div className="mx-auto mt-7 max-w-sm"><JoinForm /></div>
        </section>
        <LandingPreview />
      </main>
    </>
  )
}
