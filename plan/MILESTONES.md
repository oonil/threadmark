# Milestones

Deadline: submit by midnight PST, Sunday Nov 29, 2026 (about 13:30 IST on Mon Nov 30). Budget below is a guide.

Rule: finish and verify one milestone before starting the next one. Each milestone ends with every acceptance box checked, then a git commit.
Contract for all API work: `plan/API-CONTRACT.md`. Product background: `plan/SPEC.md`.

Legend: **BE** = backend subagent (works only in `backend/`), **FE** = frontend subagent (works only in `frontend/`), **ORCH** = the orchestrator (root, `plan/`, deploy files).

---

## M0: Scaffold (about 1 hour)
Can run **BE and FE in parallel**.

**BE**
- Node 24, TypeScript (ESM), Hono with `@hono/node-server`, `better-sqlite3`, `zod` with `@hono/zod-validator`, `tsx`, `vitest`.
- `src/app.ts` exports the Hono app. `src/index.ts` starts the server on `PORT` (default 8787).
- `GET /api/health` returns `{ ok: true }`.
- `src/env.ts` validates env with zod. SQLite opens at `DATABASE_PATH` (default `./data/app.db`) and runs `src/db/schema.sql` on startup.
- Scripts: `dev`, `build`, `start`, `typecheck`, `test`.

**FE**
- Vite + React + TypeScript, `react-router` (v7, library/data-router mode), Tailwind CSS, shadcn/ui (init with defaults; add `button`, `input`, `dialog`, `scroll-area`, `separator`, `sonner`), TanStack Query.
- `vite.config.ts` proxies `/api` to `http://localhost:8787`.
- Router with all routes from the contract as placeholder pages. Landing page calls `/api/health` and shows "Backend: ok".
- Scripts: `dev`, `build`, `typecheck`, `lint`.

**Done when**
- [ ] `backend`: `npm run typecheck && npm test && npm run dev` works, health returns ok.
- [ ] `frontend`: `npm run typecheck && npm run build` pass, landing page shows "Backend: ok" with both dev servers running.

---

## M1 — Skipped

Build and verify the core workspace in M2 and M3 before introducing agents. The Sprite spike brief remains available for reference.

---

## M2: Backend core API, no agents (about 2 hours)
**BE only.**
- Tables: `workspaces(id, key, sprite_name NULL, created_at)`, `channels(id, workspace_id, name, created_at, UNIQUE(workspace_id, name))`, `messages(id, channel_id, parent_id NULL, author, body, status, created_at)`.
- Implement every endpoint in the contract except agent triggering: `POST /api/workspaces`, `GET /api/w/:key`, `POST .../channels`, `GET .../messages`, `POST .../messages`. `agentReply` is always `null` for now. `agents` in `GET /api/w/:key` returns an empty list through M3.
- Backend modules under `backend/src/modules/` use routes, controllers, services, and SQL repositories. Workspace resolution lives in `backend/src/middleware/workspace.ts` and error handling in `backend/src/shared/`.
- Tests with vitest against an in-memory SQLite: create workspace, bad key 404, channel validation and duplicates, post and list messages, threads and `replyCount`.

**Done when**
- [ ] Every endpoint behaves exactly as in the contract (tests prove it).
- [ ] `curl` walkthrough in `backend/README.md` works end to end.

---

## M3: Frontend core, no agents (about 3 to 4 hours)
**FE only.** Start after M2 is verified and committed.
- Frontend feature APIs under `frontend/src/features/` use `frontend/src/lib/http.ts`. Contract types live in `frontend/src/types/contract.ts` and routes in `frontend/src/app/router.tsx`.
- Landing: Create workspace (calls API, saves key in `localStorage`, navigates), Join box (accepts a raw key or a full URL, extracts the key), "Continue" shortcut.
- Workspace layout: sidebar with channels and "New channel" dialog, main area with message list and composer, thread side panel (opens on click, shows replies and a reply composer).
- Render HTTP and HTTPS URLs as clickable links and support direct thread URLs.
- Not found page for a bad key. Loading and error states for every request.
- `<meta name="referrer" content="no-referrer">` in `index.html`.

**Done when**
- [ ] On a clean browser: create a workspace, create two channels, post messages and thread replies, reload the page, everything persists.
- [ ] Open the same link in another browser profile: same data.
- [ ] Typecheck and build pass.

---

## M4: Agents end to end (about 3 to 4 hours)
**BE and FE in parallel** after M3 is verified and committed.

**BE**
- In `backend/src/modules/agents/`, add instructions for `reader` and a case-insensitive parser for known mentions.
- Add a provider-independent runner in the agents module with provider-specific calls behind an adapter. Wire the messages controller to the agents service for explicit mentions in thread replies. Pass the triggering reply and thread context, save a `pending` reply, return immediately, and update the reply to `done` or `error` when the run finishes.
- Sprite is created lazily on the first agent run for the workspace, name stored in `workspaces.sprite_name`.
- In-memory rate limits: per workspace (for example 10 runs per 10 minutes), per IP, and a global cap on number of Sprites. Over the limit gives an `error` reply, not a 429.
- Concurrency: at most one running agent per workspace at a time (queue or reject with an `error` reply).
- Tests with `runAgent` mocked.

**FE**
- The composer in `frontend/src/features/messages/` shows an agent picker from `GET /api/w/:key` when the user types `@`. Add the picker and agent badge under `frontend/src/features/agents/`.
- Agent replies render with an agent badge. `pending` shows "thinking..." and the thread/message list polls every 2 seconds while anything is pending. `error` renders as an error state.
- A thread panel opens automatically for the agent reply after posting a mention.

**Done when**
- [ ] Post a note with a link and reply in its thread with `@reader summarize this`: a pending reply appears in the thread, then turns into a real summary.
- [ ] Rate limit and failure paths show a friendly error in the UI.
- [ ] No API keys or tokens appear in any response, log or the Sprite.

---

## M5: Share and polish (about 2 hours)
**FE mostly, BE for small fixes.**
- Implement the full link, Copy button, and QR code (`qrcode.react`) in the workspace feature's `share-page.tsx` for `/w/:key/share`.
- Add an "Open on another device" action to the workspace sidebar in `frontend/src/features/workspace/`.
- Mobile layout works (sidebar becomes a drawer, thread becomes a full-screen panel).
- Empty states, favicon, page titles, basic dark mode via shadcn tokens.

**Done when**
- [ ] Scan the QR code with a phone and use the workspace there.
- [ ] Looks fine at 375px width.

---

## M6: Deploy on Fly (about 2 hours)
**ORCH** (root files), BE helps with static serving.
- Hono serves `frontend/dist` with SPA fallback for non-`/api` routes.
- Root multi-stage `Dockerfile` (build frontend, build backend, run on Node 24), `fly.toml`, a Fly Volume mounted for the SQLite file (`DATABASE_PATH=/data/app.db`), one machine.
- Secrets via `fly secrets set`: `SPRITES_API_TOKEN`, `OLLAMA_CONNECTION_ID`, `OLLAMA_MODEL`.
- Make sure the Ollama connector grants access to the Sprites the app creates (label or name prefix, for example `ws-`).

**Done when**
- [ ] The public Fly URL works end to end, including `@reader`, on desktop and phone.
- [ ] Data survives a redeploy.

---

## M7: Ship (about 2 hours)
**ORCH.**
- README: what it is, architecture diagram (App + Volume + Sprite + connector), the no-login tradeoff, how to run locally.
- 60-second demo video, post on X, Bluesky, LinkedIn or Reddit tagging @flydotio.
- Submit the form with the code link, demo link and one or two sentences.
- Optional if time is left: one weird extra agent (one registry entry).

**Done when**
- [ ] Form submitted before the deadline.
