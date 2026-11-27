# Threadmark

Threadmark is a personal workspace for links, notes, and files. Organize what you save in channels, mention an agent, and keep its answer in the same thread. Built for Fly.io Hacksgiving.

![A saved article and an agent summary side by side in Threadmark](docs/threadmark-demo.png)

*Example workspace with a custom summarization agent.*

## Try it

1. Create a workspace and save an article in a channel.
2. Mention `@reader` to summarize it in up to 50 words. Add `@uncle` for a short, passive-aggressive quip in a separate reply.
3. Open the thread for the answers or Notifications for run progress. Use Share to open the workspace on another device with its link or QR code.

Anyone with the workspace link can access its contents. Share it only with people you want to have access.

## How it works

The React frontend talks to a Hono API backed by SQLite. Agent runs queue in SQLite and execute one at a time on a shared private Fly Sprite. Pi reads the thread and can retrieve public pages or supported text attachments. Model calls go through the Fly OpenAI connector, which holds the provider key. Tigris stores attachments in a private bucket.

The planned Fly deployment uses a Fly Machine to serve the app and a Fly Volume for SQLite.

## Run locally

Use Node.js 24 or newer. Install both packages and copy the environment template.

```bash
npm ci --prefix backend
npm ci --prefix frontend
cp backend/.env.example backend/.env
./dev.sh
```

Open `http://localhost:5173`. The backend listens on port 8787. For agent runs, configure the Sprites token, shared Sprite name, and authorized OpenAI connector in `backend/.env`. See [backend setup](backend/README.md) for agent and attachment configuration.

## Preview the production build

```bash
npm run build --prefix frontend
npm run build --prefix backend
(cd backend && FRONTEND_DIST=../frontend/dist npm start)
```

Open `http://localhost:8787`. Hono serves the built frontend and the API on this port. On Fly, the root Dockerfile packages both builds. Copy `fly.toml.example` to the ignored `fly.toml` and put the deployment’s app name there. Set integration credentials with Fly secrets.

## Operator reset

`/admin/reset` is a protected page for wiping **all** workspaces. Set `ADMIN_RESET_TOKEN` to at least 32 random characters in Fly secrets to enable it. You can stage this variable using the local ignored `env.sh`, then run `fly deploy` to apply it. Keep that token private and enter it only in the reset form, along with `DELETE ALL WORKSPACES`. Opening the page does not delete anything.

The reset removes workspace data, tracked Tigris attachments, and saved Sprite run results. It keeps the Fly app, volume, secrets, built-in templates, and backups. Wait for agent jobs to finish first. Direct uploads must expire before resetting. Other API requests are blocked during cleanup. If cleanup fails, database records remain for retry, although some external files may already have been removed. Run only one backend instance. This is application-data deletion, not forensic erasure of backups or disk contents.

[API contract](plan/API-CONTRACT.md) · [Product spec](plan/SPEC.md) · [Remaining milestones](plan/MILESTONES.md)
