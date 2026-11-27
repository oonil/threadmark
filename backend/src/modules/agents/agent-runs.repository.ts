import type Database from 'better-sqlite3'
import type { AgentRun, RunStatus, RunStep } from '../../shared/types.js'

type RunHistoryRow = Omit<AgentRun, 'error' | 'steps'> & { stepsJson: string; error: string | null }

type StoredRun = {
  id: string
  workspaceId: string
  triggerId: string
  replyId: string
  agent: string
  basePrompt: string
  mode: string
  model: string | null
  contextJson: string | null
  settingsJson: string | null
  status: RunStatus
  clientHash: string
  createdAt: string
}

type Execution = {
  id: string
  workspaceId: string
  triggerId: string
  replyId: string
  agent: string
  basePrompt: string
  mode: string
  model: string | null
  contextJson: string | null
  settingsJson: string | null
  spriteName: string
  channelId: string
  threadId: string
  request: string
  startedAt: number | null
}

export function createAgentRunsRepository(database: Database.Database) {
  const insert = database.prepare<StoredRun>(`
    INSERT INTO agent_runs (id, workspace_id, trigger_message_id, reply_message_id, agent,
      status, admitted, client_hash, created_at, base_prompt, mode, model, context_json, settings_json)
    VALUES (@id, @workspaceId, @triggerId, @replyId, @agent, @status,
      CASE @status WHEN 'queued' THEN 1 ELSE 0 END, @clientHash, @createdAt, @basePrompt, @mode, @model, @contextJson, @settingsJson)
  `)
  const countWorkspace = database.prepare<[string, string], { count: number }>(`
    SELECT COUNT(*) AS count FROM agent_runs WHERE workspace_id = ? AND created_at > ? AND admitted = 1
  `)
  const countClient = database.prepare<[string, string], { count: number }>(`
    SELECT COUNT(*) AS count FROM agent_runs WHERE client_hash = ? AND created_at > ? AND admitted = 1
  `)
  const notifications = database.prepare<[string], RunHistoryRow>(`
    WITH workspace_runs AS (
      SELECT r.id, r.agent, r.mode, r.status, c.id AS channelId, c.name AS channelName,
        COALESCE(m.parent_id, m.id) AS threadId, r.created_at AS createdAt, r.rowid AS sequence, r.steps_json AS stepsJson,
        CASE WHEN r.status = 'failed' THEN reply.body END AS error
      FROM agent_runs AS r
      JOIN messages AS m ON m.id = r.trigger_message_id
      JOIN messages AS reply ON reply.id = r.reply_message_id
      JOIN channels AS c ON c.id = m.channel_id
      JOIN messages AS root ON root.id = COALESCE(m.parent_id, m.id)
      WHERE r.workspace_id = ? AND c.deleted_at IS NULL AND root.deleted_at IS NULL AND reply.deleted_at IS NULL
    ), recent AS (
      SELECT * FROM workspace_runs WHERE status IN ('completed', 'failed')
      ORDER BY createdAt DESC, sequence DESC LIMIT 50
    )
    SELECT id, agent, mode, status, channelId, channelName, threadId, createdAt, stepsJson, error FROM (
      SELECT 0 AS priority, * FROM workspace_runs WHERE status IN ('queued', 'working')
      UNION ALL SELECT 1, * FROM recent
    ) ORDER BY priority, createdAt DESC, sequence DESC
  `)
  const appendStep = database.prepare<[string, string, number]>(`
    UPDATE agent_runs SET steps_json = json_insert(steps_json, '$[#]', json(?))
    WHERE id = ? AND (
      (status IN ('queued', 'working') AND json_array_length(steps_json) < 32) OR ? = 1
    )
  `)
  const next = database.prepare<[], Omit<Execution, 'spriteName'>>(`
    SELECT r.id, r.workspace_id AS workspaceId, r.trigger_message_id AS triggerId,
      r.reply_message_id AS replyId, r.agent, COALESCE(r.base_prompt, 'Return a deterministic mock thread reply.') AS basePrompt,
      r.mode, r.model, r.context_json AS contextJson, r.settings_json AS settingsJson, m.channel_id AS channelId,
      COALESCE(m.parent_id, m.id) AS threadId, m.body AS request, r.started_at AS startedAt
    FROM agent_runs AS r
    JOIN messages AS m ON m.id = r.trigger_message_id
    WHERE r.status = 'queued' AND NOT EXISTS (
      SELECT 1 FROM agent_runs WHERE status = 'working'
    )
    ORDER BY r.rowid LIMIT 1
  `)
  const claim = database.prepare<[number, string, string]>("UPDATE agent_runs SET status = 'working', started_at = ?, sprite_name = ? WHERE id = ? AND status = 'queued'")
  const finish = database.prepare<['completed' | 'failed', string]>(
    "UPDATE agent_runs SET status = ? WHERE id = ? AND status = 'working'",
  )
  const interrupted = database.prepare<[], { id: string; replyId: string; agent: string; model: string | null; settingsJson: string | null; workspaceId: string; channelId: string; spriteName: string | null; startedAt: number | null; shared: number }>(
    "SELECT r.id, r.reply_message_id AS replyId, r.agent, r.model, r.settings_json AS settingsJson, r.workspace_id AS workspaceId, m.channel_id AS channelId, COALESCE(r.sprite_name, w.sprite_name) AS spriteName, r.started_at AS startedAt, r.sprite_name IS NOT NULL AS shared " +
    "FROM agent_runs r JOIN workspaces w ON w.id = r.workspace_id JOIN messages m ON m.id = r.reply_message_id WHERE r.status = 'working'",
  )

  return {
    hasActiveRuns: () => Boolean(database.prepare<[], { count: number }>(
      "SELECT COUNT(*) AS count FROM agent_runs WHERE status IN ('queued', 'working')",
    ).get()!.count),
    savedLocations: () => database.prepare<[], { runId: string; spriteName: string; workspaceId: string | null; startedAt: number | null }>(
      `SELECT r.id AS runId, COALESCE(r.sprite_name, w.sprite_name) AS spriteName,
        CASE WHEN r.sprite_name IS NOT NULL THEN r.workspace_id ELSE NULL END AS workspaceId, r.started_at AS startedAt
        FROM agent_runs r JOIN workspaces w ON w.id = r.workspace_id
        WHERE r.started_at IS NOT NULL AND COALESCE(r.sprite_name, w.sprite_name) IS NOT NULL`,
    ).all(),
    transaction: <T>(operation: () => T) => database.transaction(operation).immediate(),
    insert: (run: StoredRun) => insert.run(run),
    countWorkspace: (workspaceId: string, since: string) => countWorkspace.get(workspaceId, since)!.count,
    countClient: (clientHash: string, since: string) => countClient.get(clientHash, since)!.count,
    notifications: (workspaceId: string): AgentRun[] => notifications.all(workspaceId).map(({ stepsJson, error, ...run }) => ({
      ...run, steps: JSON.parse(stepsJson) as RunStep[], ...(error ? { error } : {}),
    })),
    appendStep: (id: string, step: RunStep) => appendStep.run(
      JSON.stringify(step), id, Number(step.stage === 'completed' || step.stage === 'failed'),
    ),
    next: (spriteName: string) => database.transaction(() => {
      const job = next.get()
      const startedAt = Date.now()
      return job && claim.run(startedAt, spriteName, job.id).changes ? { ...job, startedAt, spriteName } : undefined
    }).immediate(),
    finish: (id: string, status: 'completed' | 'failed') => finish.run(status, id).changes,
    interrupted: () => interrupted.all(),
  }
}

export type AgentRunsRepository = ReturnType<typeof createAgentRunsRepository>
export type RunExecution = Execution
