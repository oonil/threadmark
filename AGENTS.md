# Project rules (Threadmark, Hacksgiving MVP)

A Slack-like single-user workspace. Save links and notes in channels, `@mention` an installed agent (for example `@mock`) and its reply is saved in the thread. Agents run on Fly Sprites. M4 uses a mock worker, with the OpenRouter connector planned later.

Read first: `plan/SPEC.md`, `plan/API-CONTRACT.md`, `plan/MILESTONES.md`.

## Layout
```
/AGENTS.md          this file
/plan/              specs, contract, milestones (orchestrator owns these)
/backend/src/       Hono bootstrap, middleware, shared code, db, and feature modules
/backend/test/      Vitest tests organized by module
/frontend/src/      React app setup, feature folders, shared components, and contract types
```

Read `backend/AGENTS.md` or `frontend/AGENTS.md` before working in that folder.

## Dependency rules

- Backend routes wire middleware and validators to controllers. Controllers handle HTTP, services enforce business rules, and repositories own SQL. Cross-module access goes through services. Keep Hono out of services and repositories.
- Frontend feature APIs use the shared HTTP client. Hooks own TanStack Query keys and cache behavior. Components and pages use hooks, and cross-feature imports go through each feature's `index.ts`. Keep generated shadcn primitives in `components/ui/` and shared layout components in `components/layout/`.

## Hard rules
1. **Fly.io only.** App on Fly Machines, SQLite on a Fly Volume, agents on Fly Sprites, LLM through the Fly OpenRouter connector when the provider adapter ships. No other hosting, databases, queues, auth providers or SaaS. Keep dependencies minimal.
2. **No secrets in the Sprite or in git.** Never commit `.env`. Never log workspace keys.
3. **Folder ownership.** A backend subagent edits only `backend/`. A frontend subagent edits only `frontend/`. Only the orchestrator edits `plan/` and root files.
4. **The contract is law.** `plan/API-CONTRACT.md` defines every endpoint and type. If it is wrong or incomplete, stop and report. Do not improvise API changes.
5. **One milestone at a time.** Do exactly what the current milestone in `plan/MILESTONES.md` lists, no extras. Do not start the next milestone.
6. **Verify before claiming done.** Run typecheck, tests and build. Report real output. If something could not be run (for example no Sprites token), say so plainly. Never fake a result.
7. **Keep it simple.** No login, no websockets (polling), no ORM, no state libraries beyond TanStack Query. Prefer boring code.

## Git
Ask the user before committing a milestone. Use feature-focused commits once approved.
