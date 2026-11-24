# Project rules (Personal AI Workspace, Hacksgiving MVP)

A Slack-like single-user workspace. Save links and notes in channels, `@mention` an agent (for example `@reader`) and its reply is saved in the thread. Agents run on a Fly Sprite and use the Ollama connector.

Read first: `plan/SPEC.md`, `plan/API-CONTRACT.md`, `plan/MILESTONES.md`.

## Layout
```
/agents.md          this file
/plan/              specs, contract, milestones (orchestrator owns these)
/backend/           Hono + TypeScript + SQLite (see backend/agents.md)
/frontend/          React + Vite + shadcn + react-router (see frontend/agents.md)
```

## Hard rules
1. **Fly.io only.** App on Fly Machines, SQLite on a Fly Volume, agents on Fly Sprites, LLM through the Fly Ollama connector. No other hosting, databases, queues, auth providers or SaaS. Keep dependencies minimal.
2. **No secrets in the Sprite or in git.** Never commit `.env`. Never log workspace keys.
3. **Folder ownership.** A backend subagent edits only `backend/`. A frontend subagent edits only `frontend/`. Only the orchestrator edits `plan/` and root files.
4. **The contract is law.** `plan/API-CONTRACT.md` defines every endpoint and type. If it is wrong or incomplete, stop and report. Do not improvise API changes.
5. **One milestone at a time.** Do exactly what the current milestone in `plan/MILESTONES.md` lists, no extras. Do not start the next milestone.
6. **Verify before claiming done.** Run typecheck, tests and build. Report real output. If something could not be run (for example no Sprites token), say so plainly. Never fake a result.
7. **Keep it simple.** No login, no websockets (polling), no ORM, no state libraries beyond TanStack Query. Prefer boring code.

## Git
Commit at the end of each milestone with a clear message. Use feature-focused commits, not one giant commit.
