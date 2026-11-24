# Backend rules

Owner: backend subagent. Edit only files inside `backend/`. API behavior is defined in `../plan/API-CONTRACT.md`.

## Stack
- Node 24, TypeScript (strict, ESM), Hono + `@hono/node-server`
- `better-sqlite3` (synchronous, no ORM), plain SQL
- `zod` + `@hono/zod-validator` for input validation
- `nanoid` for ids, `node:crypto` for workspace keys
- `@fly/sprites` for Sprites (M1+)
- `vitest` for tests, `tsx` for dev

## Structure
```
backend/
  package.json  tsconfig.json  .env.example  README.md
  src/
    index.ts            start server (PORT, default 8787); in production also serve ../frontend/dist
    app.ts              build and export the Hono app (no listening here, so tests can import it)
    env.ts              zod-validated env
    db/
      index.ts          open database, run schema
      schema.sql        CREATE TABLE IF NOT EXISTS ...
    routes/             HTTP only: parse input, call a service, shape the response
      health.ts  workspaces.ts  channels.ts  messages.ts
    services/           business logic and SQL
      workspaces.ts  channels.ts  messages.ts  agents.ts  runner.ts
    sprites/
      sprites.ts        getOrCreateSprite, installAgent, runAgent
    lib/
      ids.ts  errors.ts  ratelimit.ts
    spike.ts            M1 CLI
  sprite/
    agent.js            runs INSIDE the Sprite, zero dependencies
  test/                 vitest tests
```

## Conventions
- Routes never contain SQL. Services never touch `Context`.
- One error type (`AppError` with a code) mapped to the contract's error format in a single `app.onError`.
- Every `/api/w/:key/...` route resolves the workspace first and returns 404 if the key is unknown.
- Tests import `app` and use `app.request(...)` with an in-memory SQLite (`:memory:`).
- Env: `PORT`, `DATABASE_PATH`, `SPRITES_API_TOKEN`, `OLLAMA_CONNECTION_ID`, `OLLAMA_MODEL`. Only the Sprites variables may be missing before M1/M4.
- Scripts: `dev` (tsx watch), `build` (tsc), `start`, `typecheck`, `test`.

## Never
- Log or return workspace keys outside the create response and the URL the client already has.
- Put API keys in the Sprite. The Sprite only gets `OLLAMA_CONNECTION_ID` and `OLLAMA_MODEL`.
