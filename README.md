# Threadmark
 
A Slack-like workspace for one person. Save links, notes and files in channels, then `@mention` an agent to work on them. The agent's reply lands in the same thread.
 
Built for Fly.io Hacksgiving.
 
## What does it do?
- Create a workspace and get a secret link. Open it on any device (QR code included).
- Make channels, post links, notes and files, reply in threads.
- Mention an agent:
  - `@reader` summarizes a saved link, note or file in 50 words.
  - `@uncle` answers everything rudely and passive-aggressively. For fun.
- Each reply shows which model ran and how long it took.
## How does it run on Fly?
```
Browser -> Fly App (Hono + React) -> Fly Sprite (runs the agent) -> OpenAI connector -> model
              |            |
   SQLite on a Fly Volume  Tigris bucket (uploaded files)
```
- The **Fly App** serves the frontend and API, keeps messages in SQLite on a **Volume**, and stores uploaded files in a **Tigris** bucket.
- Agents run on a shared **Sprite**. It gets a prompt, calls the model, and returns text.
- Model access goes through a **Sprites connector** (OpenAI), so the API key never enters the Sprite.
## Stack
- **Frontend:** React, TypeScript, Vite, react-router, Tailwind, shadcn/ui, TanStack Query
- **Backend:** Node 24, Hono, TypeScript, SQLite (better-sqlite3), zod
- **Fly:** Machines, Volumes, Sprites (`@fly/sprites`), Connectors (OpenAI), Tigris object storage
## Run locally
```bash
./dev.sh          # backend on :8787, frontend on :5173
```
Copy `backend/.env.example` to `backend/.env` and fill in the values.
 
## Known limitations
- **No login.** Anyone with the workspace link has full access, and links can't be revoked. Don't store private info.
- **Shared Sprite.** The Free plan allows 3 Sprites, so all workspaces share one. Agents keep no data on it.
- **One machine.** SQLite on one volume, so no high availability and a short restart on deploy.
- **Free plan.** Fly's Free plan includes $5 of usage a month. Going over moves the account to pay-as-you-go. Model usage is billed separately by OpenAI.
- **Basic link and file reading.** Pages that need JavaScript or a login may not load. Long pages and files are cut off, and only some file types are supported.
- **Models can be wrong.** Message, page and file text are sent to OpenAI.
- **One agent per message**, and no memory across threads.
## Future work
Real login and link rotation, more file types, streaming replies, channel-wide digests, search and tags.
 