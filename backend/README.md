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

Restart the backend, open **Agent Library**, and add **Mock** to the workspace. Post a note, then reply in its thread with `@mock Hi, what can you do?`. The thread and workspace Notifications show its run status. Post a second mention to verify that the same private `threadmark-` Sprite is reused. The worker installs under `~/.threadmark/` and uses a content-versioned filename. It sends your greeting through Pi and the configured Fly OpenAI connector and returns the answer. Configure the connector and model as described below.

SQLite stores the queue, each workspace's Sprite reservation, and run history. Use a single backend process for this milestone. On startup, queued runs resume. For an interrupted run, Threadmark checks the same Sprite for a saved result without resubmitting the model request. If it finds a result, it updates the thread and run status together, then removes the saved result. The ten-Sprite cap applies to allocations in the database, so keep that database when reusing the same Fly organization.

## Maintain agent prompts

The startup migration seeds `mock` once in `agents_library`. Its row is the template for future installations. Each installation copies the prompt and execution mode into `agents`, scoped to its workspace. Editing a template affects future installations. Editing an installed row affects new runs in that workspace. A queued run keeps the prompt and mode it captured when submitted.

Open the configured SQLite database in `sqlite3`. Use internal workspace IDs from `agents` when targeting an installation.

```sql
SELECT workspace_id, slug, display_name FROM agents;

UPDATE agents
SET base_prompt = 'Answer briefly and use the saved thread when needed.'
WHERE workspace_id = '<internal workspace id>' AND slug = '<custom agent slug>';
```

Keep prompts between 1 and 2,000 characters. The built-in `mock` mode uses a fixed, short prompt for connectivity checks. Custom Pi agents use their stored base prompts. Prompts stay out of workspace and library API responses.

## Pi on a private Sprite

From `backend/`, run `npm run spike:pi` to check Pi and both Threadmark tools through the Fly OpenAI connector. The check uses synthetic thread text and an existing private Sprite. It creates no Threadmark messages or runs.

For the live check, set `OPENAI_BASE_URL` to the Fly gateway base URL from the connector’s **API Usage** panel and `OPENAI_MODEL` to a model that supports tool calls. See [Fly’s connector setup guide](https://fly.io/sprites/ecosystem/). The actual provider credential stays with Fly. If several workspace Sprites are reserved, use `PI_SPIKE_SPRITE` to select the existing private Sprite for the probe.

The probe starts a fresh Pi session in a temporary directory with only `read_thread` and `list_saved_links` enabled. The output reports the gateway response, completed tool calls, and whether the final answer was grounded in the tool results.

With `SPRITES_API_TOKEN`, `OPENAI_BASE_URL`, and `OPENAI_MODEL` configured, restart Threadmark and choose **Agent Library → Create agent**. Give it a mention name and a base prompt, then mention it in a thread reply. Threadmark queues its prompt, chosen model, and bounded thread snapshot, then starts Pi on the workspace Sprite. Pi can read the thread snapshot, list its URLs, and fetch readable text from public HTML or plain-text pages linked in the thread. The page tool supports standard HTTP and HTTPS ports on IPv4, checks destinations again after redirects, and limits each run to two page reads. Notifications shows whether each attempted page read succeeded. Results and failures appear in the thread and in Notifications. The default model is `OPENAI_MODEL=gpt-6-luna`.

## Backend structure

`src/index.ts` loads configuration and starts the server. `src/app.ts` wires feature modules and workspace middleware. The `db/` folder owns the SQLite client, schema, and migration.

Workspace, channel, and message routes call controllers, controllers call services, and services call repositories. Repositories contain SQL. Services enforce business rules and use other modules through their services. Shared errors, validation, and contract types are in `src/shared/`.

Run `npm run typecheck`, `npm test`, and `npm run build` from `backend/` to verify the backend.

### File attachments with Tigris

Set the private bucket name in `BUCKET_NAME` and configure the AWS variables from `.env.example`. Keep the AWS credentials in the backend environment or Fly secrets. With no bucket credentials the composer stays in text mode.

Uploads use the bounded backend path by default. To enable browser PUTs, configure Tigris CORS for the frontend origin with method PUT and allowed request headers `If-None-Match` and `Content-Type`. Verify the browser can upload an exact-size file and confirm that different sizes, overwrites, and expired URLs are rejected. Then set `TIGRIS_DIRECT_UPLOADS=true` in the backend environment. Downloads use signed Tigris URLs in either mode.

Users can save up to three files per message, each 5 MiB or less. Pi can read UTF-8 TXT, Markdown, and CSV attachments in the current thread and return one small text file with its reply.
