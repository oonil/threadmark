# End-to-End Deployment Plan: React + Hono + SQLite on Fly.io

## 1. Target Project Structure
Ensure your repository has this layout so Docker can build both folders cleanly:

```text
my-app/
├── frontend/          # React app (Vite)
│   ├── src/
│   ├── package.json
│   └── vite.config.ts
├── backend/           # Hono + SQLite app
│   ├── src/
│   │   └── index.ts
│   └── package.json
├── Dockerfile         # Root multi-stage Dockerfile
├── .dockerignore
└── fly.toml           # Fly.io configuration
```

---

## 2. Prepare the Backend (Hono + SQLite)

### A. Update SQLite Database Path
Fly.io wipes container filesystems on every deploy. Point SQLite to a persistent directory (`/data`) in production, falling back to a local file in development:

```ts
// backend/src/db.ts
const dbPath = process.env.DATABASE_PATH || './local.db';
// Pass `dbPath` to your SQLite driver (better-sqlite3, bun:sqlite, libsql, etc.)
```

### B. Serve React Static Files from Hono
Update your Hono entry point to serve API routes first, then static React assets, and finally fallback to `index.html` for client-side routing:

```ts
// backend/src/index.ts
import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';

const app = new Hono();

// 1. API Routes
app.get('/api/health', (c) => c.json({ status: 'ok' }));
// ... mount your other /api/* routes here

// 2. Serve built React assets
app.use('/*', serveStatic({ root: './public' }));

// 3. SPA Fallback (for React Router)
app.get('*', serveStatic({ path: './public/index.html' }));

const port = Number(process.env.PORT) || 3000;
console.log(`Server running on port ${port}`);

serve({ fetch: app.fetch, port });
```
*(Note: If you use **Bun** instead of Node, replace `@hono/node-server/serve-static` with `hono/bun` and export `{ port, fetch: app.fetch }`.)*

### C. Check Frontend API Calls
Ensure your React app makes relative API calls (e.g., `fetch('/api/users')`) rather than hardcoding `http://localhost:3000`.

---

## 3. Create Docker Configuration

### A. `.dockerignore` (in root)
Prevents local `node_modules` and local databases from slowing down builds:

```text
**/node_modules
**/dist
.git
.env
*.db
*.db-wal
*.db-shm
```

### B. `Dockerfile` (in root)
This multi-stage file builds React, installs backend production dependencies, and copies the React build into `./public`:

```dockerfile
# Stage 1: Build React Frontend
FROM node:22-slim AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Build & Run Hono Backend
FROM node:22-slim AS runner
WORKDIR /app

# Install backend dependencies
COPY backend/package*.json ./
RUN npm ci

# Copy backend source & built frontend into /app/public
COPY backend/ ./
COPY --from=frontend-builder /app/frontend/dist ./public

# Build TypeScript if needed (remove if running via tsx/bun)
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["npm", "start"]
```
*(Adjust `npm run build` / `npm start` in Stage 2 to match the scripts in `backend/package.json`.)*

---

## 4. Configure & Deploy to Fly.io

### Step 1: Install `flyctl` and Log In
```bash
# Install Fly CLI (macOS/Linux)
curl -L https://fly.io | sh

# Authenticate
fly auth login
```

### Step 2: Initialize the App (Without Deploying Yet)
Run this from your project root (`my-app/`):
```bash
fly launch --no-deploy
```
* Choose a unique **App Name** (this becomes `https://<app-name>.fly.dev`).
* Choose your **Region** (e.g., `bom` for Mumbai).
* Decline Postgres/Redis prompts since you are using SQLite.

### Step 3: Create the Persistent Volume for SQLite
Create a 1 GB volume in the same region you selected above:
```bash
fly volumes create sqlite_data --size 1 --region bom
```

### Step 4: Configure `fly.toml`
Ensure your generated `fly.toml` includes the `[env]` variable for SQLite and the `[[mounts]]` block:

```toml
app = "your-chosen-app-name"
primary_region = "bom"

[build]
  dockerfile = "Dockerfile"

[env]
  PORT = "3000"
  DATABASE_PATH = "/data/app.db"

[http_service]
  internal_port = 3000
  force_https = true
  auto_stop_machines = "stop"
  auto_start_machines = true
  min_machines_running = 0

[[mounts]]
  source = "sqlite_data"
  destination = "/data"
```

### Step 5: Set Secrets (Optional)
If your backend uses API keys or JWT secrets, add them securely:
```bash
fly secrets set JWT_SECRET="your-secret-value"
```

### Step 6: Deploy
```bash
fly deploy
```

---

## 5. Verification & Useful Commands

Once `fly deploy` finishes:
1. **Open your live URL:** Run `fly open` or visit `https://<your-app-name>.fly.dev`.
2. **Test the API:** Visit `https://<your-app-name>.fly.dev/api/health`.
3. **Verify SQLite persistence:** Create a record in your app, run `fly apps restart <your-app-name>`, and confirm your data is still there.

### Day-to-Day Commands
* **View live logs:** `fly logs`
* **SSH into container (to inspect `/data/app.db`):** `fly ssh console`
* **Tear down / delete temporary app:** `fly apps destroy <your-app-name>`
