import { createHash } from 'node:crypto'
import { createId } from '../../shared/ids.js'
import { AppError } from '../../shared/errors.js'
import type { AgentReplyMeta, RunProgress } from '../../shared/types.js'
import type { FilesService } from '../files/files.service.js'
import type { MessagesService } from '../messages/messages.service.js'
import type { AgentRunsRepository, RunExecution } from './agent-runs.repository.js'
import type { AgentLibraryService } from './agent-library.service.js'
import { limitReplyWords, readAgentSettings } from './agent-settings.js'
import { AgentExecutionError, type AgentContext, type AgentResult, type AgentRunner, type RunLocation } from './agents.runner.js'

const limitWindowMs = 10 * 60 * 1000
const workspaceLimit = 10
const clientLimit = 20

export function createAgentRunsService(
  repository: AgentRunsRepository,
  messages: MessagesService,
  library: AgentLibraryService,
  files: FilesService,
  runner?: AgentRunner,
  signal?: AbortSignal,
  piModel?: string,
  spriteName?: string,
) {
  let scheduled = false

  function report(id: string, progress: RunProgress) {
    if (!signal?.aborted) repository.appendStep(id, { ...progress, createdAt: new Date().toISOString() })
  }

  function finalize(run: { id: string; replyId: string; workspaceId: string; channelId: string }, status: 'completed' | 'failed', body: string, meta?: AgentReplyMeta, artifactId?: string) {
    return repository.transaction(() => {
      if (!repository.finish(run.id, status)) return false
      messages.finishAgentReply(run.replyId, status === 'completed' ? 'done' : 'error', body, meta)
      if (artifactId) files.attach(run.workspaceId, run.channelId, run.replyId, [artifactId])
      report(run.id, { stage: status })
      return true
    })
  }

  async function settle(run: { id: string; replyId: string; agent: string; model: string | null; settingsJson: string | null; workspaceId: string; channelId: string }, location: RunLocation, action: () => Promise<AgentResult>) {
    let status: 'completed' | 'failed' = 'completed'
    let body: string
    let artifactId: string | undefined
    try {
      const result = await action()
      body = limitReplyWords(typeof result === 'string' ? result : result.reply, readAgentSettings(run.settingsJson).maxReplyWords)
      if (typeof result !== 'string' && !signal?.aborted) {
        try {
          artifactId = await files.saveArtifact(run.workspaceId, run.channelId, run.id, result.artifact)
        } catch {
          throw new AgentExecutionError('The agent finished, but its file could not be saved.')
        }
      }
    } catch (error) {
      status = 'failed'
      body = error instanceof AgentExecutionError ? error.message : 'The Sprite run failed.'
      body += ` Mention @${run.agent} again to retry.`
    }
    const meta = status === 'completed' && run.model && location.spriteName && location.startedAt !== null
      ? { sprite: location.spriteName, model: run.model, durationMs: Math.max(0, Date.now() - location.startedAt) }
      : undefined
    if (!signal?.aborted && finalize(run, status, body, meta, artifactId)) {
      void runner?.cleanup?.(location).catch(() => console.error('Could not remove the saved Sprite result.'))
    }
  }

  function execute(run: RunExecution, runAgent: AgentRunner) {
    const location = { runId: run.id, spriteName: run.spriteName, startedAt: run.startedAt, workspaceId: run.workspaceId }
    return settle(run, location, async () => {
      report(run.id, { stage: 'working' })
      const personaOnly = run.agent === 'uncle'
      const context = personaOnly
        ? { root: '', recent: [], request: 'Someone at Thanksgiving dinner is asking for help. Respond in character according to your base prompt, including its profanity and attitude.' }
        : run.contextJson ? JSON.parse(run.contextJson) as AgentContext
          : messages.context(run.channelId, run.threadId, run.triggerId, run.request)
      const attachments = personaOnly ? undefined : await files.agentInputs(run.workspaceId, run.channelId, run.threadId)
      return runAgent({ ...location, agent: run.agent, basePrompt: run.basePrompt,
        mode: run.mode, model: run.model, settings: readAgentSettings(run.settingsJson), context: attachments === undefined ? context : { ...context, attachments } }, signal, (progress) => report(run.id, progress))
    }).finally(schedule)
  }

  function schedule() {
    if (!runner || !spriteName || scheduled || signal?.aborted) return
    const runAgent = runner
    scheduled = true
    setTimeout(() => {
      scheduled = false
      if (signal?.aborted) return
      const job = repository.next(spriteName)
      if (job) {
        void execute(job, runAgent).catch(() => {
          console.error('Could not persist the agent run result.')
        })
      }
    }, 0)
  }

  for (const run of repository.interrupted()) {
    const recover = runner?.recover
    if (!recover || !run.spriteName || run.startedAt === null) {
      finalize(run, 'failed', 'The app restarted during the Sprite run. Mention the agent again to retry.')
      continue
    }
    const location = { runId: run.id, spriteName: run.spriteName, startedAt: run.startedAt, workspaceId: run.shared ? run.workspaceId : undefined }
    void settle(run, location, () => recover(location, signal, (progress) => report(run.id, progress)))
      .finally(schedule).catch(() => console.error('Could not persist the recovered agent result.'))
  }
  schedule()

  return {
    assertResetReady() {
      if (repository.hasActiveRuns()) throw new AppError('UNAVAILABLE', 'Wait for queued and working agent runs to finish before resetting.')
      if (repository.savedLocations().length && !runner?.cleanup) throw new AppError('UNAVAILABLE', 'Configure the Sprite runner before resetting saved agent results.')
    },
    async removeAllSavedResults() {
      for (const { workspaceId, ...location } of repository.savedLocations()) {
        await runner!.cleanup!({ ...location, ...(workspaceId ? { workspaceId } : {}) })
      }
    },
    notifications: repository.notifications,
    post(workspaceId: string, channelId: string, parentId: string | null, body: string, clientAddress: string, fileIds: string[] = []) {
      const agents = library.mentioned(workspaceId, body)
      const response = repository.transaction(() => {
        const message = messages.create(channelId, parentId, body)
        if (fileIds.length) message.attachments = files.attach(workspaceId, channelId, message.id, fileIds)
        if (!agents.length) return { message, agentReply: null, agentReplies: [] }
        const clientHash = createHash('sha256').update(clientAddress).digest('hex')
        const since = new Date(Date.now() - limitWindowMs).toISOString()
        const agentReplies = agents.map((agent) => {
          let problem: string | undefined
          if (!runner) {
            problem = 'The agent is unavailable. Set SPRITES_API_TOKEN in backend/.env and restart the backend.'
          } else if (!spriteName) {
            problem = 'Set SPRITE_NAME to the name of the shared Fly Sprite and restart the backend.'
          } else if (agent.mode === 'pi' && !piModel) {
            problem = 'Pi is unavailable. Configure the Fly OpenAI connector and model, then restart the backend.'
          } else if (agent.mode !== 'mock' && agent.mode !== 'pi') {
            problem = 'This agent execution mode is unavailable.'
          } else if (repository.countWorkspace(workspaceId, since) >= workspaceLimit ||
              repository.countClient(clientHash, since) >= clientLimit) {
            problem = 'Too many agent runs. Try again in a few minutes.'
          }

          const mode = agent.mode === 'pi' ? 'pi' : 'mock'
          const agentReply = messages.createAgentReply(message, agent.name, mode, problem)
          const threadId = parentId ?? message.id
          const contextJson = mode === 'pi' && agent.name !== 'uncle' && !problem
            ? JSON.stringify(messages.context(channelId, threadId, message.id, body)) : null
          const runId = createId()
          repository.insert({
            id: runId, agent: agent.name, basePrompt: agent.basePrompt, mode,
            model: piModel ?? null, contextJson, settingsJson: JSON.stringify(readAgentSettings(agent.settingsJson)),
            workspaceId, triggerId: message.id, replyId: agentReply.id,
            status: problem ? 'failed' : 'queued', clientHash, createdAt: agentReply.createdAt,
          })
          report(runId, { stage: problem ? 'failed' : 'queued' })
          return agentReply
        })
        if (parentId === null) message.replyCount = agentReplies.length
        return { message, agentReply: agentReplies[0], agentReplies }
      })
      schedule()
      return response
    },
  }
}

export type AgentRunsService = ReturnType<typeof createAgentRunsService>
