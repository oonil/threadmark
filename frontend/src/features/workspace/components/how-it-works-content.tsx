import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'

export function HowItWorksContent({ action }: { action: { to: string; label: string } }) {
  return (
    <article className="mx-auto max-w-2xl space-y-8">
      <section aria-labelledby="how-it-works-title">
        <h1 id="how-it-works-title" className="text-3xl font-bold tracking-tight sm:text-4xl">How it works</h1>
        <p className="mt-3 text-muted-foreground">
          Save links, notes, and files in channels. Mention <span className="font-medium text-link">@reader</span> to
          summarize, or create your own agent. Replies stay in the thread. Track progress in Notifications.
        </p>
      </section>

      <section aria-labelledby="stack-title">
        <h2 id="stack-title" className="text-xl font-semibold">Stack</h2>
        <p className="mt-2 text-muted-foreground [&_strong]:font-semibold [&_strong]:text-foreground">
          <strong>React</strong> + <strong>Hono</strong>. Hosted on <strong>Fly Machines</strong>, with{' '}
          <strong>SQLite</strong> on a <strong>Fly Volume</strong> and files in <strong>Tigris</strong>. Agents use{' '}
          <strong>Pi</strong> on <strong>Fly Sprites</strong> through the <strong>Fly OpenAI connector</strong>.
        </p>
      </section>

      <section aria-labelledby="limitations-title">
        <h2 id="limitations-title" className="text-xl font-semibold">Limitations</h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-muted-foreground">
          <li>Your workspace link is your access key. Anyone with it can enter.</li>
          <li>Agents run one at a time, so replies may queue.</li>
          <li>Agents can read public pages and supported text files.</li>
        </ul>
      </section>

      <Link to={action.to} className={buttonVariants({ className: 'min-h-11' })}>{action.label}</Link>
    </article>
  )
}
