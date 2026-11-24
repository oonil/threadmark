> NOTE: written before the frontend/backend split. Folder `server/` is now `backend/`. Where this file disagrees with `plan/API-CONTRACT.md` or `plan/MILESTONES.md`, those two win.

# Milestone 1: Agent runs on a Sprite (end to end)

**Goal:** prove the riskiest part first. A Node/TypeScript script creates (or reuses) a Fly Sprite, installs a small `agent.js` in it, runs it, and gets a real model reply through the **Ollama connector**. No UI, no database yet.

This milestone also satisfies the hackathon rules: the agent runs on a Sprite and uses a Sprites connector.

See `SPEC.md` for the full product spec. This file covers only Milestone 1.

---

## Hard constraint: Fly.io only

Everything we run lives on Fly.io:

| Need | Fly.io piece |
|---|---|
| Frontend + backend (later milestones) | Fly App (Machines) |
| Database (later) | SQLite on a Fly Volume |
| Agent runtime | Fly Sprite (one per workspace, persistent, never deleted) |
| LLM access | Ollama **connector** (credentials stay in the Fly org, never in the Sprite) |

Rules for the coding agent:
- Do not add other hosting, databases, queues, auth providers or SaaS APIs.
- The Sprite must hold no API keys. It only knows the connector gateway URL and a connection ID.
- Keep npm dependencies minimal. The Sprite-side script must use Node's built-in `fetch` and have zero dependencies.
- The only external service involved is the model provider (Ollama), and only through the Fly connector.

---

## Manual prerequisites (done by the human, not the coding agent)

1. Sign up for Fly.io.
2. Create a Sprites API token (https://sprites.dev/account or `sprite org auth`).
3. In the Fly dashboard: Sprites > Connectors > Add connector > Ollama. Paste your Ollama API key. If Ollama is not listed, use OpenRouter instead and tell the coding agent.
4. Note the connector's **connection ID**.
5. Make sure Node 24+ is installed locally (the `@fly/sprites` SDK needs it).
6. Choose an Ollama cloud model name (for example one from the Ollama blog post: `glm-5.3`) and put it in `.env`.

Access config: after the Sprite exists, grant it access to the connector in the dashboard (Connectors > Access Configuration), then use "Test reachability".

---

## Repo layout

```
/
  SPEC.md
  MILESTONE-1.md
  .env.example
  plan/findings.md          # results of the checks below
  backend/
    package.json
    tsconfig.json
    src/
      sprites.ts            # getOrCreateSprite, installAgent, runAgent
      spike.ts              # CLI entry for this milestone
    sprite/
      agent.js              # runs INSIDE the Sprite
```

`.env.example`:
```
SPRITES_API_TOKEN=
OLLAMA_CONNECTION_ID=
OLLAMA_MODEL=
SPRITE_NAME=ws-dev
```

---

## Tasks

### 1. Scaffold
- `backend/` with TypeScript (ESM), `tsx` for running, and `@fly/sprites`.
- Load `.env`. Fail with a clear message if a variable is missing.
- Script: `npm run spike -- "your prompt here"`.

### 2. `sprite/agent.js` (runs inside the Sprite)
- Reads one JSON object from stdin:
  ```json
  { "instructions": "You are @reader...", "message": "Summarize: ...", "thread": [ { "author": "you", "body": "..." } ] }
  ```
- Builds chat messages: `instructions` as system, then `thread`, then `message` as user.
- Calls the model with plain `fetch`:
  `POST https://api.sprites.dev/v1/gateway/ollama/$OLLAMA_CONNECTION_ID/v1/chat/completions`
  with `Content-Type: application/json`, body `{ model: $OLLAMA_MODEL, messages }`, and no Authorization header.
- Prints exactly one line of JSON to stdout and nothing else: `{"reply":"..."}` on success, or `{"error":"..."}` with a non-zero exit code on failure.
- Add a timeout (60s) and basic error handling.
- Reads `OLLAMA_CONNECTION_ID` and `OLLAMA_MODEL` from the environment (passed in by the caller).

### 3. `src/sprites.ts` (runs on our side)
- `getOrCreateSprite(name)`: return the existing Sprite or create it (small size, for example 1 CPU and 512 MB).
- `installAgent(sprite)`: upload `sprite/agent.js` to a fixed path in the Sprite (for example `/workspace/agent.js`) using the SDK or the REST file API. Check https://docs.sprites.dev for the right call. After the first successful setup, create a **checkpoint**.
- `runAgent(sprite, payload)`: exec `node /workspace/agent.js`, send the payload on stdin, pass `OLLAMA_CONNECTION_ID` and `OLLAMA_MODEL` as env vars, parse stdout JSON, and enforce an overall timeout. Return `{ reply }` or throw a useful error that includes stderr.
- Never delete the Sprite.

### 4. `src/spike.ts`
- Takes the prompt from argv.
- Calls `getOrCreateSprite` > `installAgent` (only if the file is missing) > `runAgent`.
- Prints the reply and how long the call took.
- Logs whether this was a cold start (Sprite just created or woken) or a warm call.

### 5. Findings to record in `plan/findings.md`
Run these against the Sprite and write down the answers:
1. Which Node version is in the Sprite? (`node -v`)
2. Does the gateway call work from the Sprite? Which model worked?
3. Can the Sprite fetch a public URL? (`curl -sI https://example.com`) This decides whether `@reader` can read links.
4. Cold-wake latency vs warm latency (rough seconds).
5. Confirm no secrets are inside the Sprite: `env` must not contain the Ollama key or the Sprites token.
6. Anything that differed from `SPEC.md`.

---

## Acceptance criteria

- [ ] `npm run spike -- "Summarize: Sprites are persistent, hardware-isolated sandboxes."` prints a sensible model reply.
- [ ] A second run reuses the same Sprite and is faster than the first.
- [ ] After a long idle period, a run still works (Sprite wakes up).
- [ ] The Sprite environment contains no API keys or tokens.
- [ ] `agent.js` has zero npm dependencies.
- [ ] A checkpoint exists after setup.
- [ ] `plan/findings.md` answers all six questions above.

---

## Out of scope for Milestone 1
Database, HTTP API, frontend, mention parsing, rate limits, workspaces, deployment. These come in later milestones (see "Build order" in `SPEC.md`).

---

## Next milestone preview
**Milestone 2:** backend on Node/TS with SQLite (workspaces, channels, messages), the `@mention` parser, and `runAgent` wired into "post message" so the reply is saved as a thread message. Rate limits included.
