# API Contract (source of truth for frontend and backend)

Backend: Hono, JSON over HTTP, base path `/api`. No auth: the workspace `key` in the URL is the credential.
If you need to change anything here, stop and tell the orchestrator. Do not change it unilaterally.

## Conventions
- IDs are short random strings (nanoid, 12 chars). Timestamps are ISO 8601 strings (UTC).
- Workspace `key` is 24+ random URL-safe characters. Never log it. Never return it from any list endpoint.
- Errors always look like: `{ "error": { "code": "NOT_FOUND", "message": "..." } }`
  Codes: `BAD_REQUEST` (400), `NOT_FOUND` (404), `RATE_LIMITED` (429), `INTERNAL` (500), `UNAVAILABLE` (503).
- An unknown workspace key returns 404 `NOT_FOUND` on every `/api/w/:key/...` route.

## Types

```ts
type Message = {
  id: string;
  channelId: string;
  parentId: string | null;      // null = top-level, otherwise the id of the thread root
  author: "you" | `agent:${string}`;   // e.g. "agent:mock"
  body: string;
  status: "done" | "pending" | "error";  // "pending"/"error" only for agent messages
  createdAt: string;
  runStatus?: "queued" | "working" | "completed" | "failed";
  runMode?: "mock" | "pi";
  meta?: { sprite: string; model: string; durationMs: number } | null;
  attachments?: { id: string; filename: string; size: number }[];
  replyCount: number;           // number of thread replies (0 for replies themselves)
};

type Channel = { id: string; name: string; description: string | null; createdAt: string };
type AgentSettings = { answerMode: "strict" | "open"; maxOutputTokens: number; maxReplyWords: number | null; temperature: number | null };
type AgentInfo = { name: string; displayName: string; description: string; available?: boolean; mode?: "mock" | "pi"; settings?: AgentSettings };
type AgentTemplate = { name: string; displayName: string; description: string; installed: boolean };
```

## Endpoints

### POST /api/admin/reset

Destructive operator-only reset for the single backend instance. Disabled unless `ADMIN_RESET_TOKEN` is configured with at least 32 characters. Requires `Authorization: Bearer <ADMIN_RESET_TOKEN>` and JSON `{ "confirmation": "DELETE ALL WORKSPACES" }`. Missing/incorrect credentials or disabled configuration return 404 `NOT_FOUND`; repeated incorrect attempts return 429 `RATE_LIMITED`. Tokens must never appear in URLs, storage, logs, or responses. A supplied Origin must match the request host.

Returns `200 { "ok": true }` only after deleting all workspace rows, channels (including unsorted), messages, installed agents, runs, file records, tracked Tigris objects, and saved Sprite run results. Built-in agent templates, infrastructure, secrets, and backups are retained. Existing links stop working; creating a new workspace still works. Refuse with 503 `UNAVAILABLE` while runs/other API requests are active, direct-upload URLs are still valid, cleanup dependencies are unavailable, or external cleanup fails. During reset other API requests receive 503; health remains available. External cleanup can partially complete on failure; retain database records for retry. GET requests never reset anything. This is application-data deletion, not forensic erasure of backups or storage media.

### GET /api/health
`200 { "ok": true }`

### POST /api/workspaces
Creates a workspace with a built-in `unsorted` channel with a fixed name and description. This channel cannot be deleted. Body: none.
`201 { "key": "<24+ chars>" }`

### GET /api/w/:key
`200 { "channels": Channel[], "agents": AgentInfo[] }`
Deleted channels are omitted. The `unsorted` channel appears first. Other channels are ordered by createdAt ascending. 404 for an unknown key. `agents` contains installed agents only. `name` is the stable mention slug. Installed agents have `available: false` when the Sprites runner is unavailable.

### GET /api/w/:key/agents-library

`200 { "agents": AgentTemplate[] }`. Lists built-in templates in demo order: Uncle, Reader. Reports whether each is installed in this workspace. Prompts stay server-side.

### POST /api/w/:key/agents-library/:name/install

Installs a copy of the selected template in this workspace. Body: none. Returns `201 AgentInfo` on first install and `200 AgentInfo` on a repeat. Unknown templates return 404 `NOT_FOUND`.

### POST /api/w/:key/agents

Creates a custom Pi agent in the workspace. Body: `{ "name": string, "displayName": string, "description": string, "basePrompt": string, "settings"?: Partial<AgentSettings> }`. The mention name is 1–40 lowercase letters, digits or internal dashes. Display name is 1–80 characters, description is 1–200, and base prompt is 1–2,000, with surrounding whitespace trimmed. Names are unique within the workspace and library template names are reserved. Returns `201 AgentInfo` with effective settings and without the prompt. Settings default to open scope, 512 output tokens per model call, no reply word cap, and provider-default temperature. Token bounds are 64–2048, word bounds are 10–500 when set, and temperature bounds are 0–2 when set. Agents decline unrelated general questions. Strict scope accepts only the duties defined in the base prompt. Open scope also accepts free-form requests about saved content that fit the agent’s instructions. Uncle uses no thread content or tools. Settings are captured when a run is queued. Invalid or duplicate names and reserved template names return 400 `BAD_REQUEST`.

### GET /api/w/:key/agents/:name/prompt

`200 { "basePrompt": string }`. Returns the saved prompt of the installed agent in this workspace, with `Cache-Control: no-store`. Requires a valid workspace key. Returns 404 `NOT_FOUND` if the workspace or installed agent is missing.

### POST /api/w/:key/channels
Body: `{ "name": string, "description"?: string }`. Name is 1 to 40 chars, trimmed, lowercase letters/digits/dashes only, and unique among active channels in the workspace. Description is trimmed and limited to 200 chars. Omitted or blank descriptions are returned as `null`.
`201 Channel`. Invalid input or duplicate name returns 400 `BAD_REQUEST`.

### PATCH /api/w/:key/channels/:channelId
Body: `{ "name"?: string, "description"?: string }` with at least one field. The same validation rules as channel creation apply. Omitted fields keep their values. An empty or whitespace-only description clears it.

`200 Channel`. Invalid input, a duplicate name, or an attempt to edit `unsorted` returns 400 `BAD_REQUEST`. A missing channel or one outside the workspace returns 404 `NOT_FOUND`.

### DELETE /api/w/:key/channels/:channelId
Body: none. Returns 204 and hides the channel and its messages. The name becomes available for a new channel with its own ID and empty message history. Deleting `unsorted` returns 400 `BAD_REQUEST`. A missing, already deleted, or out-of-workspace channel returns 404 `NOT_FOUND`.

### GET /api/w/:key/channels/:channelId/messages
Query: `parentId` (optional). All message endpoints return 404 `NOT_FOUND` if the channel is absent or outside the workspace. On GET and POST a supplied `parentId` must identify a visible top-level message in the same channel. An invalid parent returns 400 `BAD_REQUEST`.
- Without `parentId`: top-level messages of the channel, oldest first, with `replyCount`.
- With `parentId`: the replies of that thread, oldest first (the root is not included).
`200 { "messages": Message[] }`

### POST /api/w/:key/channels/:channelId/messages
Body: `{ "body": string, "parentId"?: string, "fileIds"?: string[] }` (body up to 8000 chars).
`201 { "message": Message, "agentReply": Message | null, "agentReplies": Message[] }`
- Agent replies are returned in mention order. The legacy agentReply field is the first reply or null.
- Without Sprites configuration, an explicit mention of an installed agent in a channel message or thread reply saves the user message and returns an agent reply with a setup error and a failed run. No Sprite is allocated.

### DELETE /api/w/:key/channels/:channelId/messages/:messageId
Body: none. Returns 204 and hides the message. Deleting a top-level message hides its entire thread. Deleting a reply removes it from the thread and its reply count. A missing or hidden message, or one outside the channel, returns 404 `NOT_FOUND`.

### Attachments
- POST /api/w/:key/channels/:channelId/files accepts { filename, size } and returns 201 { id, uploadUrl, headers, direct }. PUT the raw bytes at uploadUrl within five minutes.
- PUT /api/w/:key/channels/:channelId/files/:fileId accepts the raw bytes and returns 204 in bounded backend mode.
- POST /api/w/:key/channels/:channelId/files/:fileId/complete checks storage and returns 200 { id, filename, size }.
- DELETE /api/w/:key/channels/:channelId/files/:fileId discards an unattached upload and returns 204.
- GET /api/w/:key/channels/:channelId/files/:fileId/download redirects with 302 to a short-lived attachment download for visible messages. Hidden or out-of-scope files return 404.
- Message creation accepts up to three distinct ready file IDs in fileIds. An empty body requires an attachment. Workspace details include optional filesEnabled when storage is configured. Unavailable storage returns 503 UNAVAILABLE.

### Agent runs (M4)

- Successful agent messages may include run metadata. Duration is measured from the start of execution to the saved result. Older messages or runs without known metadata omit the field or return null.

- Explicit case-insensitive mentions in channel messages or thread replies trigger the installed agents on the configured shared private Fly Sprite. A channel invocation places the agent replies under that channel message.
- The user message and each agent reply and run are saved atomically in the same thread. Limits are applied per run. A run that cannot be admitted gets its own failed reply. The deployment processes admitted runs sequentially in submission order across workspaces.
- `runStatus` is `queued` or `working` while the agent message is pending, `completed` when it is done, or `failed` on error. Agent replies carry `runMode: "mock"` or `"pi"`. Clients poll every 2 seconds while a displayed run is active.
- Every workspace starts with Uncle and Reader installed. Existing workspaces receive missing defaults at startup. Resolve each distinct installed agent in first-mention order, ignoring mentions in URLs. Repeated mentions of the same agent queue one run. Unknown and uninstalled mentions remain plain text. The startup migration removes the retired Ask template and its workspace installations. Previous replies and run history remain readable. Installed custom agents use Pi on the shared Sprite through the Fly OpenAI connector. Model, prompt, and bounded thread context are captured at queue time. Pi can read the supplied thread, fetch saved public pages, and read or create text attachments when storage is configured.

### GET /api/w/:key/notifications

`200 { "runs": AgentRun[] }`. Runs in hidden channels or threads and runs with hidden agent replies are omitted. Active runs appear first. Each group is newest first, with up to 50 completed or failed runs.

```ts
type AgentRun = {
  id: string;
  agent: string;
  mode: "mock" | "pi";
  status: "queued" | "working" | "completed" | "failed";
  channelId: string;
  channelName: string;
  threadId: string;
  createdAt: string;
  steps: { stage: string; createdAt: string; statusCode?: number }[];
  error?: string;
};
```

Run steps are ordered from earliest to latest. They report queue, Sprite, worker, connector, tool, and result events as applicable. On worker disconnect or backend restart, a recoverable run stays working while the backend checks the Sprite and result path pinned to the run for a saved result. Rechecking does not submit the model request again. Older runs may have no steps. Failed runs include the user-facing error. Steps omit prompts, credentials, thread content, and raw provider output.

## Frontend routes (client side)
| URL | Page |
|---|---|
| `/` | Landing: create workspace, join box, "continue" if a key is saved |
| `/how-it-works` | Public guide to Threadmark and its Fly Sprite workflow |
| `/join` | Join box (paste a key or full link) |
| `/receive-share` | Installed Android PWA receives GET `title`, `text`, and `url` shares. Preview and explicitly save links/text to the last saved workspace's `unsorted` channel using the existing message endpoint. No saved workspace: ask the user to open one first and share again. |
| `/admin/reset` | Operator reset form: password input for admin token, exact typed confirmation, explicit destructive submit, and success/failure state. No navigation link or automatic submission. |
| `/w/:key` | Redirects to the built-in `unsorted` channel |
| `/w/:key/c/:channelId` | Channel: message list, composer, thread panel |
| `/w/:key/c/:channelId/t/:messageId` | Same, with a thread open |
| `/w/:key/notifications` | Agent run history with links to threads |
| `/w/:key/agents-library` | Browse and install agent templates |
| `/w/:key/agents/:agentName` | Agent details, availability, and invocation instructions |
| `/w/:key/how-it-works` | Same guide inside the workspace sidebar and layout |
| `/w/:key/share` | Share link, copy button, QR code |
| Unknown workspace key | Clear a matching saved shortcut and redirect to `/` |
| Anything else | Not found page with a link to `/` |

## Dev and prod wiring
- Backend dev port: `8787`. Frontend dev port: `5173`, with a Vite proxy `/api` to `http://localhost:8787`.
- Production: one Fly App. The Hono server also serves the built frontend from `frontend/dist` with an SPA fallback (any non-`/api` path returns `index.html`).
