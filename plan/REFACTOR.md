# Refactor R1: proper structure (behavior-preserving)
 
Goal: reorganize the working M0 to M3 code into a clean, scalable structure before adding agents (M4). **No behavior changes, no API changes, no new features.** The existing tests and the API contract are the safety net.
 
Current smells (from the file tree):
- `backend/src/services/core.ts` holds everything (workspaces, channels, messages, SQL and logic mixed).
- `backend/src/app.ts` probably holds routes and handlers together.
- `frontend/src/hooks/workspace-queries.ts` is one file for all queries and mutations.
- `frontend/src/components/` is flat, and `pages/` mixes layout, placeholders and real pages.
- `dist/`, `data/app.db` and `tree.md` are in the repo.
Read all existing code first. Move code with `git mv` where possible so history is kept. Commit once per phase.
 
---
 
## Rules for both sides
- Same behavior before and after. Run typecheck, tests and build before starting (baseline) and after each phase.
- Files stay small: aim for under 150 lines, one responsibility per file, one component per file.
- kebab-case file names, named exports (no default exports except where a tool requires them).
- No dead code: delete `placeholder.tsx`, unused helpers and unused deps once nothing imports them.
- Update the folder's `AGENTS.md` at the end so the new structure and dependency rules are documented there.
---
 
## Phase B: Backend (edit only `backend/`)
 
### Target structure (feature modules)
```
backend/src/
  index.ts                        bootstrap only: load env, open db, start server
  app.ts                          build the Hono app: middleware, error handler, mount routers
  config/
    env.ts                        zod-validated env
  db/
    client.ts                     open database (path from env), export it
    migrate.ts                    run schema.sql
    schema.sql
  shared/
    errors.ts                     AppError + error codes
    error-handler.ts              app.onError, maps AppError to the contract's error format
    validate.ts                   small wrapper around @hono/zod-validator
    ids.ts                        nanoid helpers, workspace key generator
    types.ts                      shared types (Message, Channel, AgentInfo) matching the contract
  middleware/
    workspace.ts                  resolves :key to a workspace (404 if unknown), sets it on the context
  modules/
    health/
      health.routes.ts
    workspaces/
      workspaces.routes.ts        paths + validators, wires to the controller
      workspaces.controller.ts    HTTP only: read input, call service, build the response
      workspaces.service.ts       business logic
      workspaces.repository.ts    SQL only
      workspaces.schemas.ts       zod schemas for input
    channels/        (same five files)
    messages/        (same five files; replyCount and thread logic live in the service/repository)
    agents/                       registry only for now (reader); mention parser and runner arrive in M4
      agents.registry.ts
  sprites/                        arrives in M1 (unchanged by this refactor)
backend/test/
  helpers/create-test-app.ts      in-memory db + app factory
  modules/<module>.test.ts        tests mirror the module structure
```
 
### Dependency rules (enforce these)
`routes -> controller -> service -> repository -> db`
- Routes: only paths, validators and middleware. No logic.
- Controllers: take the Hono context, call the service, return the JSON response. No SQL, no business rules.
- Services: business rules (validation beyond shape, uniqueness, thread rules). No Hono imports, no SQL.
- Repositories: the only place with SQL. No business rules, no Hono imports.
- A module never imports another module's repository. Cross-module calls go through the other module's service.
- Use `createFactory` from `hono/factory` (or typed `Context<Env, Path>`) so path params and context variables stay type-safe in controllers.
### Tasks
1. Baseline: `npm run typecheck && npm test && npm run build`, record the result.
2. Create the folders above. Split `services/core.ts` into the three modules' services and repositories. Split `app.ts` into routes, controllers and the error handler.
3. Move `env.ts` to `config/`, `db/index.ts` to `db/client.ts`, and add `db/migrate.ts`.
4. Move the workspace lookup into `middleware/workspace.ts` so no controller re-checks the key.
5. Reorganize the tests to mirror the modules (keep every existing assertion). Add repository-level or service-level tests only where a rule has none (for example channel name rules, thread replyCount).
6. Delete `backend/dist`, `backend/data/app.db` from git tracking. Add them to `.gitignore`.
7. Update `backend/AGENTS.md` and `backend/README.md` with the structure and rules.
### Done when
- [ ] `npm run typecheck`, `npm test` and `npm run build` pass, with no test removed or weakened.
- [ ] `grep -r "SELECT\|INSERT\|UPDATE\|DELETE" src` finds SQL only inside `*.repository.ts` and `db/`.
- [ ] No file in `modules/*/` except `*.routes.ts` and `*.controller.ts` imports from `hono`.
- [ ] `services/core.ts` no longer exists.
- [ ] The curl walkthrough in `backend/README.md` still works unchanged.
---
 
## Phase F: Frontend (edit only `frontend/`)
 
### Target structure (feature folders)
```
frontend/src/
  main.tsx                          mount only
  app/
    providers.tsx                   QueryClientProvider, Toaster
    router.tsx                      route table only
    paths.ts                        route path builders (was lib/paths.ts)
  components/
    ui/                             shadcn only (generated by the CLI)
    layout/                         shared building blocks: page-shell, empty-state, loading-state, error-state
  features/
    workspace/
      api/workspace.api.ts          create, get
      hooks/use-workspace.ts        queries and mutations
      components/                   join-form.tsx, share-panel.tsx
      pages/                        landing-page.tsx, join-page.tsx, share-page.tsx, workspace-layout.tsx
      lib/                          saved-key.ts (localStorage), extract-key.ts
      index.ts                      public exports of the feature
    channels/
      api/channels.api.ts
      hooks/use-channels.ts
      components/                   channel-list.tsx, new-channel-dialog.tsx
      pages/channel-page.tsx
      index.ts
    messages/
      api/messages.api.ts
      hooks/                        use-messages.ts, use-post-message.ts
      components/                   message-list.tsx, message-item.tsx, composer.tsx, thread-panel.tsx
      index.ts
    agents/
      components/                   agent-badge.tsx, mention-picker.tsx   (used in M4)
      index.ts
  lib/
    http.ts                         fetch wrapper, ApiError, JSON handling (was part of api.ts)
    utils.ts                        cn() and tiny helpers
  types/
    contract.ts                     Message, Channel, AgentInfo (copied from the contract)
  pages/
    not-found-page.tsx
```
Use the `@/` import alias (configure in `tsconfig` and `vite.config.ts` if not already).
 
### Rules
- **Pages are thin:** a page reads route params, calls hooks and composes components. No `fetch`, no big JSX blobs.
- **Layers:** `api (fetch functions) -> hooks (TanStack Query) -> components -> pages`. Components never call `fetch` or `api` directly, they use hooks.
- **Query keys:** one `keys` object per feature (for example `messagesKeys.list(key, channelId, parentId)`), no string literals scattered around.
- **Features talk to each other only through their `index.ts`.** No deep imports across features.
- **shadcn:** `components/ui` contains only shadcn-generated files. Do not hand-edit them except theme tokens. Add what is missing with the CLI (for example `sidebar`, `sheet`, `textarea`, `badge`, `skeleton`, `tooltip`, `dropdown-menu`, `popover`) and compose app components outside `ui/`. Use the shadcn `Sidebar` component for the workspace layout (drawer on mobile).
- **Styling:** Tailwind classes with shadcn tokens (`bg-background`, `text-muted-foreground`, and so on), no hard-coded colors, use `cn()` for conditional classes.
- Every data view keeps loading, empty and error states (use the shared components in `components/layout`).
### Tasks
1. Baseline: `npm run typecheck && npm run build`, and click through the app once (create workspace, channels, messages, thread).
2. Create the folders. Split `lib/api.ts` into `lib/http.ts` plus each feature's `api/*.api.ts`. Split `hooks/workspace-queries.ts` into each feature's hooks with a keys object.
3. Break `workspace-layout.tsx`, `channel.tsx`, `app-sidebar.tsx` and `composer.tsx` into smaller components per the structure. Move `message-item.tsx` into `features/messages/components`.
4. Move `router.tsx`, `paths.ts` and providers into `app/`. Move shared types to `types/contract.ts`.
5. Delete `pages/placeholder.tsx` and unused code. Add the `@/` alias if missing.
6. Remove `frontend/dist` from git tracking and add it to `.gitignore`.
7. Update `frontend/AGENTS.md` with the structure and rules.
### Done when
- [ ] `npm run typecheck` and `npm run build` pass with no warnings introduced.
- [ ] The same click-through works exactly as before: create workspace, create channel, post a message, open a thread, reload, join from a pasted link.
- [ ] No component imports from an `api/` folder. No file imports from another feature's internals.
- [ ] No file over about 150 lines unless there is a clear reason noted in a comment.
- [ ] `components/ui` contains only shadcn-generated components.
---
 
## Phase H: Hygiene (orchestrator, root)
1. Root `.gitignore`: `node_modules`, `dist`, `.env`, `backend/data`, `*.db`.
2. Delete `tree.md` (or add a script that regenerates it, do not commit a stale copy).
3. Update the root `AGENTS.md` with the new structure and the dependency rules above.
4. Update `plan/MILESTONES.md` so M2 to M5 refer to the new paths (for example "add the agent runner in `backend/src/modules/agents/`, messages controller calls it via the agents service").
5. One final smoke test of both apps, then commit.
---
 
