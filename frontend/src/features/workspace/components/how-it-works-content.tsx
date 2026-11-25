import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { sampleRequest } from '../fixtures'

export function HowItWorksContent({ action }: { action: { to: string; label: string } }) {
  return (
    <article className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">How Threadmark works</h1>
        <p className="mt-3 text-muted-foreground">Save what you find, then ask an agent about it when you need it.</p>
      </div>

      <ol className="list-decimal space-y-5 pl-5 marker:font-semibold marker:text-link">
        <li className="pl-2">
          <h2 className="font-semibold">Save a link or note</h2>
          <p className="mt-1 text-muted-foreground">Create a workspace and drop an article or a note into a channel like #reading-list.</p>
        </li>
        <li className="pl-2">
          <h2 className="font-semibold">Ask in a thread</h2>
          <p className="mt-1 text-muted-foreground">
            Open Agent Library and choose Create agent. Use <code>note-helper</code> as the mention name,
            <strong> Note Helper</strong> as the display name, and “Summarize saved articles” as the description.
            For the base prompt, enter “Read public pages linked in this thread and summarize them in plain language.”
            Send the link with this mention, or use it in a reply to a saved article:
          </p>
          <p className="mt-2 rounded-md bg-accent px-3 py-2 font-medium text-accent-foreground">{sampleRequest.body}</p>
        </li>
        <li className="pl-2">
          <h2 className="font-semibold">Keep the answer with the source</h2>
          <p className="mt-1 text-muted-foreground">
            The answer appears in the same thread. Open Notifications to follow progress or see why a run failed.
          </p>
        </li>
      </ol>

      <section aria-labelledby="fly-workflow-title">
        <h2 id="fly-workflow-title" className="text-xl font-semibold">What runs on Fly</h2>
        <p className="mt-2 text-muted-foreground">
          The first agent request starts a private Fly Sprite for the workspace. Later requests reuse it.
          Pi reads the thread and any relevant public page linked there, calls the model through the Fly OpenAI
          connector, and sends the answer back to Threadmark. Fly holds the OpenAI key.
        </p>
        <a href="https://fly.io/sprites/ecosystem/#use-sprites-with-openai" referrerPolicy="no-referrer"
          className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-link underline-offset-4 hover:underline">
          Fly’s OpenAI connector guide
        </a>
      </section>

      <div>
        <p className="mb-3 text-sm text-muted-foreground">
          Your workspace link grants access. Share it only with people you want to have that access.
        </p>
        <Link to={action.to} className={buttonVariants({ className: 'min-h-11' })}>{action.label}</Link>
      </div>
    </article>
  )
}
