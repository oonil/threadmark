import type { RunStep } from '@/types/contract'

const labels: Record<string, string> = {
  queued: 'Run queued',
  working: 'Run started',
  sprite_connecting: 'Looking up the private Sprite',
  sprite_reused: 'Found the private Sprite',
  pi_installing: 'Installing Pi on the Sprite',
  sprite_provisioning: 'Creating a private Sprite',
  sprite_created: 'Private Sprite created',
  worker_started: 'Sprite worker started',
  pi_started: 'Pi started',
  checking_scope: 'Checking the agent’s role',
  outside_scope: 'Request is outside the agent’s role',
  scope_check_failed: 'Could not check the agent’s role',
  model_requested: 'Sent a model request',
  model_responded: 'Connector responded',
  fixture_responded: 'Local fixture responded',
  read_thread: 'Pi read the thread',
  list_attachments: 'Listed thread attachments',
  read_attachment: 'Read a thread attachment',
  write_attachment: 'Prepared a downloadable file',
  list_saved_links: 'Pi listed saved links',
  reading_saved_page: 'Reading a saved page',
  read_saved_page: 'Saved page read',
  saved_page_failed: 'Could not read saved page',
  pi_finished: 'Pi process exited',
  pi_start_failed: 'Pi could not start',
  connector_unreachable: 'Could not reach the connector',
  connector_timeout: 'Model request timed out',
  connector_stream_interrupted: 'Model response stream interrupted',
  checking_sprite_result: 'Checking Sprite for result',
  invalid_model_request: 'Model request rejected locally',
  request_limit: 'Pi request limit reached',
  completed: 'Answer saved to the thread',
  failed: 'Run failed',
}

const stepTime = new Intl.DateTimeFormat(undefined, { timeStyle: 'medium' })

export function RunTimeline({ steps = [] }: { steps?: RunStep[] }) {
  return (
    <details className="px-2 pb-2 text-sm">
      <summary className="w-fit cursor-pointer rounded-sm text-muted-foreground hover:text-foreground">
        Run details
      </summary>
      {steps.length === 0 ? (
        <p className="mt-1.5 text-xs text-muted-foreground">No steps were recorded for this run.</p>
      ) : (
        <ol className="mt-1.5 space-y-1 text-xs">
          {steps.map((step, index) => (
            <li key={index} className="flex gap-2">
              <time dateTime={step.createdAt} className="shrink-0 tabular-nums text-muted-foreground">
                {stepTime.format(new Date(step.createdAt))}
              </time>
              <span>
                {labels[step.stage] ?? 'Run progress'}
                {step.statusCode !== undefined && ` (HTTP ${step.statusCode})`}
              </span>
            </li>
          ))}
        </ol>
      )}
    </details>
  )
}
