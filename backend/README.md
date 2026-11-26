# Threadmark backend

Use Node.js 24 or newer. Install dependencies with `npm ci`, copy `.env.example` to `.env`, and run `npm run dev` from this directory. By default the API listens on port 8787 and SQLite lives at `./data/app.db`.

Run `npm run typecheck`, `npm test`, and `npm run build` for local checks.

## Agents on Fly Sprites

Set `SPRITES_API_TOKEN` and `SPRITE_NAME` in the backend environment. Threadmark creates the configured Sprite if it is missing and uses private access. It installs Pi if needed. Keep the Sprites token in the backend environment or Fly secrets.

Authorize the shared Sprite in the Fly OpenAI connector settings. Copy the connector gateway from its API Usage panel into `OPENAI_BASE_URL` and set `OPENAI_MODEL`. Use a model that supports tool calls. [Fly connector setup](https://fly.io/sprites/ecosystem/)

To check a live run, post a link with `@reader Summarize this` and open Notifications. If the run fails while connecting to the Sprite, check its name and token permissions. If Fly or OpenAI denies connector access, check authorization for the configured Sprite. Run a single backend process. Queued work resumes after restart, and the backend attempts to recover the stored results of interrupted runs.

## Attachments on Tigris

Set `BUCKET_NAME` and the AWS settings from `.env.example` for a private bucket. Without storage credentials, the composer stays in text mode. Users can save up to three files per message, each up to 5 MiB. Pi can read UTF-8 TXT, Markdown, and CSV attachments and return one small text file.

Uploads use the backend by default. For direct uploads, configure Tigris CORS for the frontend origin with method PUT and request headers `If-None-Match` and `Content-Type`. Verify that overwrites, wrong sizes, and expired URLs are rejected before setting `TIGRIS_DIRECT_UPLOADS=true`. Downloads use signed URLs in either mode.
