CREATE TABLE IF NOT EXISTS workspaces (
  id TEXT PRIMARY KEY NOT NULL,
  key TEXT NOT NULL UNIQUE,
  sprite_name TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS channels (
  id TEXT PRIMARY KEY NOT NULL,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id),
  name TEXT NOT NULL,
  description TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY NOT NULL,
  channel_id TEXT NOT NULL REFERENCES channels(id),
  parent_id TEXT REFERENCES messages(id),
  author TEXT NOT NULL,
  body TEXT NOT NULL,
  meta_json TEXT,
  status TEXT NOT NULL,
  deleted_at TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS messages_by_thread ON messages (channel_id, parent_id, created_at);

CREATE TABLE IF NOT EXISTS agents_library (
  slug TEXT PRIMARY KEY NOT NULL CHECK (length(slug) BETWEEN 1 AND 40 AND slug NOT GLOB '*[^a-z0-9-]*'),
  display_name TEXT NOT NULL,
  description TEXT NOT NULL,
  base_prompt TEXT NOT NULL CHECK (length(base_prompt) BETWEEN 1 AND 2000),
  mode TEXT NOT NULL,
  settings_json TEXT
);

CREATE TABLE IF NOT EXISTS agents (
  workspace_id TEXT NOT NULL REFERENCES workspaces(id),
  slug TEXT NOT NULL,
  library_slug TEXT REFERENCES agents_library(slug),
  settings_json TEXT,
  display_name TEXT NOT NULL,
  description TEXT NOT NULL,
  base_prompt TEXT NOT NULL CHECK (length(base_prompt) BETWEEN 1 AND 2000),
  mode TEXT NOT NULL,
  PRIMARY KEY (workspace_id, slug)
);

CREATE TABLE IF NOT EXISTS agent_runs (
  id TEXT PRIMARY KEY NOT NULL,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id),
  trigger_message_id TEXT NOT NULL REFERENCES messages(id),
  reply_message_id TEXT NOT NULL UNIQUE REFERENCES messages(id),
  agent TEXT NOT NULL,
  base_prompt TEXT,
  mode TEXT NOT NULL DEFAULT 'mock',
  model TEXT,
  context_json TEXT,
  settings_json TEXT,
  steps_json TEXT NOT NULL DEFAULT '[]',
  started_at INTEGER,
  sprite_name TEXT,
  status TEXT NOT NULL CHECK (status IN ('queued', 'working', 'completed', 'failed')),
  admitted INTEGER NOT NULL CHECK (admitted IN (0, 1)),
  client_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS agent_runs_by_trigger_agent ON agent_runs (trigger_message_id, agent);
CREATE INDEX IF NOT EXISTS agent_runs_by_workspace ON agent_runs (workspace_id, created_at);
CREATE INDEX IF NOT EXISTS agent_runs_by_client ON agent_runs (client_hash, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS agent_runs_one_working_per_workspace
  ON agent_runs (workspace_id) WHERE status = 'working';

CREATE TRIGGER IF NOT EXISTS protect_default_channel
BEFORE DELETE ON channels WHEN OLD.name = 'unsorted'
BEGIN
  SELECT RAISE(ABORT, 'The unsorted channel cannot be deleted');
END;

CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id),
  channel_id TEXT NOT NULL REFERENCES channels(id),
  message_id TEXT REFERENCES messages(id),
  storage_key TEXT NOT NULL UNIQUE,
  filename TEXT NOT NULL,
  size INTEGER NOT NULL,
  uploader TEXT NOT NULL CHECK (uploader IN ('user', 'agent')),
  state TEXT NOT NULL CHECK (state IN ('pending', 'ready', 'discarded')),
  client_hash TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS files_by_message ON files (message_id);
CREATE INDEX IF NOT EXISTS files_by_workspace ON files (workspace_id, created_at);
CREATE INDEX IF NOT EXISTS files_by_client ON files (client_hash, created_at);
