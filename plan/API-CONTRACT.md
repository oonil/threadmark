# API Contract (source of truth for frontend and backend)

Backend: Hono, JSON over HTTP, base path `/api`. No auth: the workspace `key` in the URL is the credential.
If you need to change anything here, stop and tell the orchestrator. Do not change it unilaterally.

## Conventions
- IDs are short random strings (nanoid, 12 chars). Timestamps are ISO 8601 strings (UTC).
- Workspace `key` is 24+ random URL-safe characters. Never log it. Never return it from any list endpoint.
- Errors always look like: `{ "error": { "code": "NOT_FOUND", "message": "..." } }`
  Codes: `BAD_REQUEST` (400), `NOT_FOUND` (404), `RATE_LIMITED` (429), `INTERNAL` (500).
- An unknown workspace key returns 404 `NOT_FOUND` on every `/api/w/:key/...` route.

## Types

```ts
type Message = {
  id: string;
  channelId: string;
  parentId: string | null;      // null = top-level, otherwise the id of the thread root
  author: "you" | `agent:${string}`;   // e.g. "agent:reader"
  body: string;
  status: "done" | "pending" | "error";  // "pending"/"error" only for agent messages
  createdAt: string;
  replyCount: number;           // number of thread replies (0 for replies themselves)
};

type Channel = { id: string; name: string; createdAt: string };
type AgentInfo = { name: string; description: string };   // e.g. { name: "reader", ... }
```

## Endpoints

### GET /api/health
`200 { "ok": true }`

### POST /api/workspaces
Creates a workspace with a built-in, non-deletable `unsorted` channel. Body: none.
`201 { "key": "<24+ chars>" }`

### GET /api/w/:key
`200 { "channels": Channel[], "agents": AgentInfo[] }`
The `unsorted` channel appears first. Other channels are ordered by createdAt ascending. 404 for an unknown key. Through M3, `agents` is an empty list.

### POST /api/w/:key/channels
Body: `{ "name": string }` (1 to 40 chars, trimmed, lowercase letters/digits/dashes only, unique within the workspace).
`201 Channel`. Invalid or duplicate name: 400 `BAD_REQUEST`.

### GET /api/w/:key/channels/:channelId/messages
Query: `parentId` (optional). Both message endpoints return 404 `NOT_FOUND` if the channel is absent or outside the workspace. On either endpoint a supplied `parentId` must identify a top-level message in the same channel. An invalid parent returns 400 `BAD_REQUEST`.
- Without `parentId`: top-level messages of the channel, oldest first, with `replyCount`.
- With `parentId`: the replies of that thread, oldest first (the root is not included).
`200 { "messages": Message[] }`

### POST /api/w/:key/channels/:channelId/messages
Body: `{ "body": string, "parentId"?: string }` (body 1 to 8000 chars).
`201 { "message": Message, "agentReply": Message | null }`
- Through M3, mentions are saved as text and `agentReply` is always `null`.

### Deferred agent behavior (M4)

- An explicit `@<agentName>` mention for a known agent in a thread reply triggers an agent reply with `status: "pending"`. The runner receives the triggering reply and thread context through a provider adapter.
- The agent reply uses the same `parentId` as the triggering reply.
- The agent runs in the background. When it finishes, the same message row is updated: `body` becomes the reply text and `status` becomes `"done"`, or `"error"` with a short human-readable error as the body.
- Clients learn about completion by polling the messages endpoint (every 2 seconds while any visible message is `pending`). No websockets.
- Rate limit exceeded on agent runs: the user message is still saved, `agentReply` is a message with `status: "error"` and body explaining the limit. Do not return 429 for this case.
- Unknown `@names` are ignored (plain text).

## Deferred agent registry (M4)
```ts
{ name: "reader", description: "Summarize a note or a saved link", instructions: "..." }
```
Adding an agent = adding one entry. The frontend gets the list from `GET /api/w/:key` and uses it for the `@` picker.

## Frontend routes (client side)
| URL | Page |
|---|---|
| `/` | Landing: create workspace, join box, "continue" if a key is saved |
| `/join` | Join box (paste a key or full link) |
| `/w/:key` | Redirects to the built-in `unsorted` channel |
| `/w/:key/c/:channelId` | Channel: message list, composer, thread panel |
| `/w/:key/c/:channelId/t/:messageId` | Same, with a thread open |
| `/w/:key/share` | Share link, copy button, QR code |
| anything else or bad key | Not found page with a link to `/` |

## Dev and prod wiring
- Backend dev port: `8787`. Frontend dev port: `5173`, with a Vite proxy `/api` to `http://localhost:8787`.
- Production: one Fly App. The Hono server also serves the built frontend from `frontend/dist` with an SPA fallback (any non-`/api` path returns `index.html`).
