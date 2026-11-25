import { Link } from 'react-router'
import { workspacePath } from '@/app/paths'
import { Button } from '@/components/ui/button'
import { JoinForm } from '../components/join-form'
import { LandingPreview } from '../components/landing-preview'
import { PublicHeader } from '../components/public-header'
import { useCreateWorkspace } from '../hooks/use-workspace'
import { getSavedWorkspace } from '../lib/saved-key'

export function LandingPage() {
  const saved = getSavedWorkspace()
  const create = useCreateWorkspace()

  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-4xl px-5 py-12 text-center sm:py-16">
        <section aria-labelledby="landing-title" className="mx-auto max-w-2xl">
          <h1 id="landing-title" className="text-4xl leading-tight font-bold tracking-tight sm:text-5xl">Save what you find. Ask an agent when you need it.</h1>
          <p className="mx-auto mt-4 max-w-lg text-lg text-muted-foreground">
            Threadmark is a personal workspace for links and notes. Organize them in channels, mention an agent in a thread, and keep the answer next to the source.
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
        <a href="https://fly.io/hacksgiving/" referrerPolicy="no-referrer"
          className="mt-4 inline-flex min-h-11 items-center text-sm text-muted-foreground underline-offset-4 hover:underline">
          Built for Fly.io Hacksgiving
        </a>
      </main>
    </>
  )
}
