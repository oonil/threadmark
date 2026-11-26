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

## M4: Mock Reader on Fly Sprites

**BE and FE in parallel** using the updated contract.

- Backend enables `@reader` with a Sprites token, persists runs and replies, and executes a versioned mock worker on a private Sprite per workspace. Reuse the same Sprite on subsequent runs. Resume queued work and mark interrupted working runs failed on restart.
- Enforce submission limits of 10 runs per workspace and 20 per IP per 10 minutes, with at most 10 allocated workspace Sprites. Preserve user replies when limited.
- Frontend shows queued, working, completed and failed runs in threads and the Notifications page. Label the results as mock. Poll while runs are active.
- Verify two real Sprite runs, reuse, and status persistence. Connector setup, public-page retrieval and custom agents follow separately. The next provider adapter is the Fly OpenRouter connector.

---

## M4 follow-up: Agent Library and installable Mock

**BE and FE in parallel** using the updated contract.

- Seed an editable, shared `mock` definition in `agents_library`. A workspace explicitly installs a copy into `agents`. Snapshot the installed base prompt and mode for queued runs. Preserve existing Reader history and allow previously queued Reader runs to finish through mock execution.
- Add the Agent Library, install action, and installed-agent sidebar, details, and picker. Verify installation scope, restart, and two real Sprite runs with the same workspace.
- Keep Mock available for verification. Follow separately with live Pi execution and workspace agent creation.

---

## M4 follow-up: Custom agents and live Pi tasks

- Create a workspace-scoped agent through Agent Library and invoke it by mentioning its slug in a thread.
- Queue the configured model, base prompt and bounded thread snapshot. Run a fresh Pi session through the Fly OpenRouter connector using only the read-thread and list-saved-links tools.
- Verify a live run, workspace isolation, failure feedback, persisted reply links in Notifications, and compatibility with Mock.

---

## Workspace follow-up: Soft deletion

- Hide deleted channels and messages from workspace views. Protect `unsorted`, remove deleted threads from Notifications, and verify existing links and counts.

## R2: Channel and thread polish

- Group 1 fixes duplicate link previews, reveals metadata on completed Pi replies, and makes failures compact. Group 2 polishes density, status labels, navigation, and the composer after Group 1 verification. Retry is deferred.

## M5: Share and polish (about 2 hours)
**FE mostly, BE for small fixes.**
- Implement the full link, Copy button, and QR code (`qrcode.react`) in the workspace feature's `share-page.tsx` for `/w/:key/share`.
- Add an "Open on another device" action to the workspace sidebar in `frontend/src/features/workspace/`.
- Mobile layout works (sidebar becomes a drawer, thread becomes a full-screen panel).
- Empty states, favicon, page titles, basic dark mode via shadcn tokens.
- Update the Hacksgiving landing page and add the shared How it works guide on the public site and in the workspace sidebar.

**Done when**
- [ ] Scan the QR code with a phone and use the workspace there.
- [ ] Looks fine at 375px width.

---

## Hacksgiving follow-up: File attachments

- Add private Tigris storage, workspace-scoped attachment access, and Pi read and write tools. Verify the file-to-agent-to-file demo.

## Hacksgiving follow-up: Agent settings and channel mentions

- Add agent answer controls and queue snapshots. Queue each distinct installed agent mentioned in a message, one at a time per workspace, and save replies in the same thread.

## Hacksgiving follow-up: Built-in demo agents

- Seed Uncle and Reader in the library and auto-install them in every workspace. Remove the retired Ask template and its installations at startup.

## Hacksgiving follow-up: Shared Sprite

- Configure one private Sprite name for the deployment and create it on demand if it is missing. Run queued agents in separate per-run directories and preserve recovery for legacy runs.
- Show the saved base prompt on installed agent pages in a collapsed section that reads from the workspace on demand.

## M6: Deploy on Fly (about 2 hours)
**ORCH** (root files), BE helps with static serving.
- Hono serves `frontend/dist` with SPA fallback for non-`/api` routes.
- Root multi-stage `Dockerfile` (build frontend, build backend, run on Node 24), `fly.toml`, a Fly Volume mounted for the SQLite file (`DATABASE_PATH=/data/app.db`), one machine.
- Configure `SPRITES_API_TOKEN` via Fly secrets. Add OpenRouter connector configuration only when that adapter ships.

**Done when**
- [ ] The public Fly URL works end to end, including an installed agent run, on desktop and phone.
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
