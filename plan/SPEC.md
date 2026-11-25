> NOTE: `plan/API-CONTRACT.md` supersedes this spec where they differ.
> Threadmark runs installable `@mock` agents and custom Pi agents on real Fly Sprites. SQLite holds shared templates in `agents_library` and workspace agents in `agents`. Pi uses the Fly OpenRouter connector and read-only tools over thread text and saved URLs. Page retrieval is deferred. The Ollama setup below describes the earlier design.


# Threadmark: Core Spec (Hacksgiving MVP)

A Slack-like workspace for one person. Save links and notes in channels, and `@mention` an agent to do something with them. Agent output is saved in the same thread.

**Core principle:** the workspace is the foundation. Agents extend what you can do with it.

**Deadline:** submit by midnight PST, Sunday Nov 29, 2026.
**Hackathon requirements:** the agent runs on a Fly Sprite and uses at least one Sprites connector. Threadmark uses OpenRouter for live Pi runs.

---

## 1. Scope

### In
- Create a workspace and get a secret link. Open it on any device.
- Channels: create, list.
- Messages: create, list. Thread replies.
- `@mention` parsing. Agents are config, run by one shared runtime.
- Install `@mock` to test Sprite execution or create a custom Pi agent with a workspace-specific base prompt.
- Agent reply saved into the thread. Users can upload and download attachments, and Pi can read and produce text attachments.
- Basic keyword search over messages (only if time is left).

### Out (for now)
- Login, accounts, passwords.
- GitHub connector, `@developer`, `@organizer`, `@researcher`.
- Tags and rich link previews.
- Agent builder UI, scheduled/recurring tasks.
- Editing messages and restoring deleted items.

---

## 2. Architecture

```
Browser
   |
Fly App (Node/TS): serves frontend + API
   |  SQLite on a Fly Volume
   |  holds SPRITES_API_TOKEN
   |  @fly/sprites SDK -> sprite.exec(...)
   v
Sprite (one per workspace, persistent, hibernates when idle, never deleted)
   |  runs agent.js
   |  calls the LLM via the Ollama connector gateway
   v
Result JSON on stdout -> App saves it as a thread reply
```

- **Fly App:** frontend, backend API, database.
- **Sprite:** the agent runtime. LLM calls happen inside it, because the connector gateway is reachable only from an authorized Sprite.
- **Connector:** Ollama. The API key stays in the Fly org. The Sprite only knows the gateway URL and a connection ID.

### Sprite lifecycle
- One Sprite per workspace, named `ws-<workspace_id>`.
- Created lazily on the first agent call. Never deleted.
- Take a checkpoint after setup, for rollback.

---

## 3. Workspace access (no login)

- Creating a workspace generates a long random key (24+ random characters).
- URL: `/w/<key>`. Anyone with the link has access.
- "Join workspace" = paste the key or open the link.
- Never log keys. No endpoint lists workspaces.
- Document this tradeoff in the README.

### Abuse protection (required)
- Rate limit agent calls per workspace and per IP.
- Create the Sprite only on the first agent call.
- Global cap on total workspaces/Sprites.

---

## 4. Data model (SQLite)

```sql
workspaces(id, key, sprite_name, created_at)
channels(id, workspace_id, name, created_at)
messages(id, channel_id, parent_id NULL, author, body, created_at)
agents(id, name, instructions, created_at)
```

- `author` is `"you"` or `"agent:<name>"`.
- `parent_id` is NULL for top-level messages and set for thread replies.
- Agents are seeded in code, not edited from the UI.

---

## 5. API

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/workspaces` | create workspace, returns `{ key }` |
| GET | `/api/w/:key` | workspace info + channels |
| POST | `/api/w/:key/channels` | create channel |
| GET | `/api/w/:key/channels/:id/messages` | list messages |
| POST | `/api/w/:key/channels/:id/messages` | post message (body, optional parent_id) |

Posting a message that contains an `@agent` mention triggers the agent run (section 7).

---

## 6. Frontend pages

The workspace key is always in the URL, so any link works on any device (there is no login).

| URL | Page |
|---|---|
| `/` | Landing: **Create workspace** button and a **Join** box (paste a key or link). If a key is saved in `localStorage`, show "Continue to your workspace". |
| `/join` | Same join box as a standalone page (paste a key or full link, then redirect to `/w/:key`). |
| `/w/:key` | Workspace home. Redirects to the first channel, or shows "Create your first channel" if none exist. |
| `/w/:key/c/:channelId` | Channel view: message list, composer, thread side panel. |
| `/w/:key/c/:channelId/t/:messageId` | Optional deep link to an open thread. |
| `/w/:key/share` | Share panel (or a modal): full link, Copy button, QR code, so you can open the workspace on a phone from a laptop. |
| any bad key | "Workspace not found" page with a link back to `/`. |

### Layout (workspace pages)
- **Sidebar:** channel list, "New channel", and a "Share / open on another device" button.
- **Main:** messages of the current channel, composer at the bottom.
- **Thread panel:** opens on the right when you click a message's replies. Agent replies appear here.

### Frontend notes
- Save the last used key in `localStorage` for the "Continue" shortcut.
- Add `<meta name="referrer" content="no-referrer">` so the key in the URL does not leak through clicked links.
- Composer: typing `@` shows a small list of agents (`@reader`).
- Show a "thinking..." placeholder in the thread while an agent run is in progress.
- Out of scope for now: a short pairing code for adding devices (the share link and QR cover this). Listed under long-term ideas.

---

## 7. Agent run flow

1. User posts a thread reply containing an explicit `@reader ...` mention.
2. Backend saves the message, then parses the mention.
3. Backend loads the agent config and builds a payload:
   ```json
   { "instructions": "...", "message": "...", "thread": [ ... ] }
   ```
4. Backend gets or creates the workspace Sprite.
5. Backend calls `sprite.exec('node agent.js')` and passes the payload (stdin or a file).
6. `agent.js` calls the model through the Ollama gateway and prints JSON `{ "reply": "..." }`.
7. Backend saves the agent reply with `author = "agent:reader"` and the same thread root as the triggering reply.

### agent.js (inside the Sprite)
- Reads the payload.
- Uses any OpenAI-compatible client with `base_url = https://api.sprites.dev/v1/gateway/ollama/<CONNECTION_ID>/v1` and a dummy `api_key`.
- For a URL in the message, fetches the page text first (verify the Sprite has internet access).
- Prints the reply JSON to stdout, nothing else.

---

## 8. Environment variables

**Fly App**
- `SPRITES_API_TOKEN`
- `OLLAMA_CONNECTION_ID`
- `OLLAMA_MODEL`
- `DATABASE_PATH` (on the volume)

**Sprite** (set by the setup script)
- `OLLAMA_CONNECTION_ID`
- `OLLAMA_MODEL`

---

## 9. Setup you must do by hand

1. Sign up for Fly.io.
2. Create a Sprites API token.
3. Add the Ollama connector in the Fly dashboard (Sprites > Connectors) with your Ollama API key, and grant it to your Sprite.
4. Check that the Ollama connector is available for your org. If not, use OpenRouter.
5. Check that the Sprite can fetch URLs from the internet.
6. Note: `@fly/sprites` requires Node 24+.

---

## 10. Build order

1. Scaffold the backend and frontend.
2. Build and verify the core SQLite API for workspaces, channels, messages, and thread replies.
3. Verify the complete workspace flow in the browser, including reopening a workspace in a second profile.
4. Add explicit agent mentions in thread replies. Route provider calls through a backend adapter and pass the triggering reply and thread context. Validate the first provider integration in this milestone.
5. Add sharing and mobile polish, deploy on Fly, and submit the demo.

## 11. Definition of done

- [ ] Create a workspace and reopen it by link on another device (share link or QR code).
- [ ] Create a channel and post a message with a link.
- [ ] `@reader summarize this` produces a reply in the thread.
- [ ] Agent runs on a Sprite and uses the Ollama connector.
- [ ] Rate limits in place.
- [ ] Deployed on Fly, README written, demo posted, form submitted.

---

## 12. Long-term vision (for the README)

An extensible personal knowledge workspace that stays useful without AI and gets more powerful as agents and tools are added. Later: short expiring pairing codes for adding devices, more agents (`@researcher`, `@developer`, `@organizer`), tags and previews, real login, an agent builder, recurring tasks, and connecting knowledge across channels.
