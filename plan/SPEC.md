# Threadmark product spec

Threadmark is a personal workspace for links, notes, and files. Channels organize saved content, and threads keep follow-ups and agent replies with their source. The [API contract](API-CONTRACT.md) defines routes and response types.

## Workspace

- Create or reopen a workspace with its link. A share page provides the link and a QR code. Continue opens the last saved workspace.
- The workspace key grants access. There are no accounts or passwords. Keep keys out of logs and referrer headers.
- The protected `unsorted` channel is available by default. Users can create, rename, describe, and delete other channels, and post or delete messages and replies.
- The public and workspace versions of **How it works** explain the flow. The workspace navigation includes channels, agents, notifications, and sharing.

## Agents

- Uncle and Reader are installed in every workspace. Users can create custom Pi agents with their own prompts and answer settings. The installed agent page shows its saved prompt on demand.
- A channel message or thread reply can mention multiple installed agents. Each distinct mention queues a separate reply in order. Notifications shows run progress and links to the source thread.
- The Node backend stores the queue and results in SQLite. It runs one job at a time on the shared private `SPRITE_NAME`, creating the Sprite if needed. Pi runs in a workspace- and run-specific directory and calls OpenAI through Fly’s connector. The worker saves a result so the backend can recover it after an interruption.
- Pi can read public pages linked in the thread and supported text attachments. It can return a small text file when storage is configured. Uncle runs without thread content or tools.

## Infrastructure

The planned deployment uses a Fly Machine and a Fly Volume for SQLite. A private Tigris bucket holds attachments. The backend holds Sprites and storage credentials. Fly holds the OpenAI credential. Development setup is in the [backend README](../backend/README.md).
