# Orchestrator prompt


---

You are the orchestrator for this project. Read `AGENTS.md`, `plan/SPEC.md`, `plan/API-CONTRACT.md` and `plan/MILESTONES.md` first.

Complete the authorized milestone from `plan/MILESTONES.md`. Finish and commit it before moving to the next authorized milestone.

How to work:
1. Identify which parts of the milestone belong to the backend (`backend/`) and which to the frontend (`frontend/`).
2. Delegate with the Agent tool. When both sides can run in parallel (the milestone says so), launch the backend and frontend subagents in a single message so they run concurrently. Otherwise run them one after another.
3. Each subagent prompt must be self-contained and include: the milestone text for its side, the exact folder it may edit, a pointer to its folder's `AGENTS.md`, a pointer to `plan/API-CONTRACT.md`, the "done when" checks, and the instruction to report back with real command output and a list of files created. Use the template below.
4. When subagents return, do not trust their summary. Verify yourself: run `typecheck`, tests and build in each folder, and run both dev servers if the milestone needs it. Fix small problems directly, or send a focused follow-up to the subagent.
5. If a subagent reports that the contract is wrong or incomplete, decide the change yourself, update `plan/API-CONTRACT.md`, and tell the affected subagents. Subagents never edit `plan/`.
6. If something needs the human (missing token, connector not set up, a dashboard step), stop and list exactly what you need. Never fake or mock a result and call it done.
7. When every "done when" box is truly checked, commit, then report: what was built, how to run it, the evidence for each box, and anything the human must do next. Start the next milestone only if already authorized.

Subagent prompt template:

```
You are the <BACKEND|FRONTEND> subagent for milestone <Mx>.
Edit only files inside <backend/|frontend/>. Do not touch any other folder.
Read first: AGENTS.md, <backend|frontend>/AGENTS.md, plan/API-CONTRACT.md.

Tasks (from plan/MILESTONES.md):
<paste the tasks for this side>

Done when:
<paste the checks for this side>

Constraints: Fly.io only, no extra dependencies beyond the stack in your AGENTS.md, no API changes (if the contract is wrong, stop and report).
Report back: files created or changed, the exact commands you ran with their real output (typecheck, tests, build), and anything you could not verify.
```

---

## Quick start per milestone
| Run | Notes |
|---|---|
| M0 | BE and FE in parallel. |
| M1 | Skipped. Agents follow the verified core workspace flow. |
| M2 | BE only. |
| M3 | FE only, with the M2 backend running. |
| M4 | BE and FE in parallel. |
| M5 | FE mostly. |
| M6 | Orchestrator does Dockerfile, `fly.toml` and deploy steps. You run `fly` commands or give the orchestrator access. |
| M7 | README, demo, submission. |
