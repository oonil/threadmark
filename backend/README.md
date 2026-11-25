# Threadmark API

From `backend/`, run `npm ci` and `npm run dev` on Node 24. The API listens on port 8787 and creates a local SQLite database at `./data/app.db`.

## Local walkthrough

Use a second shell. The workspace key is a credential. Keep it in the shell and share it only when granting access.

```sh
api=http://localhost:8787/api
curl -fsS "$api/health"
workspace_key=$(curl -fsS -X POST "$api/workspaces" |
  node -pe 'JSON.parse(require("node:fs").readFileSync(0, "utf8")).key')
workspace="$api/w/$workspace_key"
channel_id=$(curl -fsS --json '{"name":"notes"}' "$workspace/channels" |
  node -pe 'JSON.parse(require("node:fs").readFileSync(0, "utf8")).id')
messages="$workspace/channels/$channel_id/messages"
root_id=$(curl -fsS --json '{"body":"Saved link https://example.com"}' "$messages" |
  node -pe 'JSON.parse(require("node:fs").readFileSync(0, "utf8")).message.id')
node -pe 'JSON.stringify({ body: "A reply", parentId: process.argv[1] })' "$root_id" |
  curl -fsS --json @- "$messages"
curl -fsS "$workspace"
curl -fsS "$messages"
curl -fsS --get --data-urlencode "parentId=$root_id" "$messages"
```

The workspace response lists the notes channel. The channel listing shows the saved link with a reply count of one. The thread listing shows the reply.

## Mock agent on Fly Sprites

Create a Sprites API token for your Fly organization and put it in the ignored `backend/.env` file as `SPRITES_API_TOKEN`, or export it in the shell that starts the backend. On Fly Machines, set it as an app secret. See the [Fly Sprites Quickstart](https://docs.sprites.dev/quickstart/). Without a token, installed Mock is listed as unavailable and thread mentions show a setup error.

Restart the backend, open **Agent Library**, and add **Mock** to the workspace. Post a note, then reply in its thread with `@mock test this thread`. The thread and workspace Notifications show its run status. Post a second mention to verify that the same private `threadmark-` Sprite is reused. The worker installs under `~/.threadmark/` and uses a content-versioned filename. It returns mock text without a model connector or page retrieval.

SQLite stores the queue, each workspace's Sprite reservation, and run history. Use a single backend process for this milestone. On startup, queued runs resume and runs interrupted during execution are marked failed. The ten-Sprite cap applies to allocations in the database, so keep that database when reusing the same Fly organization.

## Maintain agent prompts

The startup migration seeds `mock` once in `agents_library`. Its row is the template for future installations. Each installation copies the prompt and execution mode into `agents`, scoped to its workspace. Editing a template affects future installations. Editing an installed row affects new runs in that workspace. A queued run keeps the prompt and mode it captured when submitted.

Open the configured SQLite database in `sqlite3`. Use internal workspace IDs from `agents` when targeting an installation.

```sql
SELECT workspace_id, slug, display_name FROM agents;

UPDATE agents_library
SET base_prompt = 'Return a deterministic mock reply using the supplied thread context.'
WHERE slug = 'mock';

UPDATE agents
SET base_prompt = 'Return a deterministic mock reply for this workspace.'
WHERE workspace_id = '<internal workspace id>' AND slug = 'mock';
```

Keep prompts between 1 and 2,000 characters. The current `mock` mode carries the prompt to the worker for future provider compatibility and produces deterministic text from thread context. Prompts stay out of workspace and library API responses.

## Backend structure

`src/index.ts` loads configuration and starts the server. `src/app.ts` wires feature modules and workspace middleware. The `db/` folder owns the SQLite client, schema, and migration.

Workspace, channel, and message routes call controllers, controllers call services, and services call repositories. Repositories contain SQL. Services enforce business rules and use other modules through their services. Shared errors, validation, and contract types are in `src/shared/`.

Run `npm run typecheck`, `npm test`, and `npm run build` from `backend/` to verify the backend.
