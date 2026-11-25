# Backend rules

Owner: backend subagent. Edit only files inside `backend/`. API behavior is defined in `../plan/API-CONTRACT.md`.

## Stack

- Node 24, strict ESM TypeScript, Hono with `@hono/node-server`
- `better-sqlite3` with plain SQL, Zod with `@hono/zod-validator`
- Nano ID for record IDs, Node crypto for workspace keys
- Vitest for tests and tsx for development

## Structure

```
src/
  index.ts           loads configuration, opens the database, starts the server
  app.ts             assembles dependencies, middleware, routers, and error handling
  config/            environment validation
  db/                SQLite client, migration, and schema
  shared/            contract types, errors, validation, and ID generation
  middleware/        resolves workspace keys to IDs
  modules/
    health/          health route
    workspaces/      routes, controller, service, repository, and schemas
    channels/        routes, controller, service, repository, and schemas
    messages/        routes, controller, service, repository, and schemas
    agents/          SQLite agent library, workspace installations, runs, and notifications
  sprites/           Fly SDK transport and versioned mock worker
test/
  db/                SQLite setup tests
  helpers/           in-memory app factory
  modules/           module-level API tests
```

## Dependency rules

- Routers wire paths, validators, middleware, and controllers. Controllers read Hono context, call services, and format responses.
- Services enforce business rules without importing Hono or writing SQL. Repositories contain SQL and depend on the database.
- Cross-module calls use the other module's service. Only module routes and controllers import Hono.
- Resolve the workspace in middleware before serving any workspace route. Map errors to the contract in the shared error handler.
- Use an in-memory database and `app.request(...)` for API tests. Run `npm run typecheck`, `npm test`, and `npm run build`.

## Credentials

Keep workspace keys out of logs. Return the key only when creating a workspace. Keep the Sprites API token in the backend. The mock worker has no connector credentials. Keep base prompts out of public responses.
