import { createHash } from 'node:crypto'
import { createId } from '../../shared/ids.js'
import type { AgentReplyMeta, RunProgress } from '../../shared/types.js'
import type { MessagesService } from '../messages/messages.service.js'
import type { WorkspacesService } from '../workspaces/workspaces.service.js'
import type { AgentRunsRepository, RunExecution } from './agent-runs.repository.js'
import type { AgentLibraryService } from './agent-library.service.js'
import { AgentExecutionError, type AgentContext, type AgentRunner, type RunLocation } from './agents.runner.js'

const limitWindowMs = 10 * 60 * 1000
const workspaceLimit = 10
const clientLimit = 20
const spriteLimit = 10

export function createAgentRunsService(
  repository: AgentRunsRepository,
  messages: MessagesService,
  workspaces: WorkspacesService,
  library: AgentLibraryService,
  runner?: AgentRunner,
  signal?: AbortSignal,
  piModel?: string,
) {
  let scheduled = false

  function report(id: string, progress: RunProgress) {
    if (!signal?.aborted) repository.appendStep(id, { ...progress, createdAt: new Date().toISOString() })
  }

  function finalize(run: { id: string; replyId: string }, status: 'completed' | 'failed', body: string, meta?: AgentReplyMeta) {
    return repository.transaction(() => {
      if (!repository.finish(run.id, status)) return false
      messages.finishAgentReply(run.replyId, status === 'completed' ? 'done' : 'error', body, meta)
      report(run.id, { stage: status })
      return true
    })
  }

  async function settle(run: { id: string; replyId: string; agent: string; model: string | null }, location: RunLocation, action: () => Promise<string>) {
    let status: 'completed' | 'failed' = 'completed'
    let body: string
    try {
      body = await action()
    } catch (error) {
      status = 'failed'
      body = error instanceof AgentExecutionError ? error.message : 'The Sprite run failed.'
      body += ` Mention @${run.agent} again to retry.`
    }
    const meta = status === 'completed' && run.model && location.spriteName && location.startedAt !== null
      ? { sprite: location.spriteName, model: run.model, durationMs: Math.max(0, Date.now() - location.startedAt) }
      : undefined
    if (!signal?.aborted && finalize(run, status, body, meta)) {
      void runner?.cleanup?.(location).catch(() => console.error('Could not remove the saved Sprite result.'))
    }
  }

  function execute(run: RunExecution, runAgent: AgentRunner) {
    const location = { runId: run.id, spriteName: run.spriteName, startedAt: run.startedAt }
    return settle(run, location, () => {
      report(run.id, { stage: 'working' })
      const context = run.contextJson ? JSON.parse(run.contextJson) as AgentContext
        : messages.context(run.channelId, run.threadId, run.triggerId, run.request)
      return runAgent({ ...location, agent: run.agent, basePrompt: run.basePrompt,
        mode: run.mode, model: run.model, context }, signal, (progress) => report(run.id, progress))
    }).finally(schedule)
  }

  function schedule() {
    if (!runner || scheduled || signal?.aborted) return
    const runAgent = runner
    scheduled = true
    setTimeout(() => {
      scheduled = false
      if (signal?.aborted) return
      for (let job = repository.next(); job; job = repository.next()) {
        void execute(job, runAgent).catch(() => {
          console.error('Could not persist the agent run result.')
        })
      }
    }, 0)
  }

  for (const run of repository.interrupted()) {
    const recover = runner?.recover
    if (!recover || run.startedAt === null) {
      finalize(run, 'failed', 'The app restarted during the Sprite run. Mention the agent again to retry.')
      continue
    }
    const location = { runId: run.id, spriteName: run.spriteName, startedAt: run.startedAt }
    void settle(run, location, () => recover(location, signal, (progress) => report(run.id, progress)))
      .finally(schedule).catch(() => console.error('Could not persist the recovered agent result.'))
  }
  schedule()

  return {
    notifications: repository.notifications,
    post(workspaceId: string, channelId: string, parentId: string | null, body: string, clientAddress: string) {
      const agent = parentId ? library.mentioned(workspaceId, body) : undefined
      if (!agent) return { message: messages.create(channelId, parentId, body), agentReply: null }
      const response = repository.transaction(() => {
        const message = messages.create(channelId, parentId, body)
        const clientHash = createHash('sha256').update(clientAddress).digest('hex')
        const since = new Date(Date.now() - limitWindowMs).toISOString()
        let problem: string | undefined
        if (!runner) {
          problem = 'The agent is unavailable. Set SPRITES_API_TOKEN in backend/.env and restart the backend.'
        } else if (agent.mode === 'pi' && !piModel) {
          problem = 'Pi is unavailable. Configure the Fly OpenAI connector and model, then restart the backend.'
        } else if (agent.mode !== 'mock' && agent.mode !== 'pi') {
          problem = 'This agent execution mode is unavailable.'
        } else if (repository.countWorkspace(workspaceId, since) >= workspaceLimit ||
            repository.countClient(clientHash, since) >= clientLimit) {
          problem = 'Too many agent runs. Try again in a few minutes.'
        } else if (!workspaces.reserveSprite(workspaceId, spriteLimit)) {
          problem = 'The workspace Sprite limit has been reached.'
        }

        const mode = agent.mode === 'pi' ? 'pi' : 'mock'
        const agentReply = messages.createAgentReply(message, agent.name, mode, problem)
        const contextJson = mode === 'pi' && !problem && parentId
          ? JSON.stringify(messages.context(channelId, parentId, message.id, body)) : null
        const runId = createId()
        repository.insert({
          id: runId, agent: agent.name, basePrompt: agent.basePrompt, mode,
          model: piModel ?? null, contextJson,
          workspaceId, triggerId: message.id, replyId: agentReply.id,
          status: problem ? 'failed' : 'queued', clientHash, createdAt: agentReply.createdAt,
        })
        report(runId, { stage: problem ? 'failed' : 'queued' })
        return { message, agentReply }
      })
      schedule()
      return response
    },
  }
}

export type AgentRunsService = ReturnType<typeof createAgentRunsService>
