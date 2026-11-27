# Remaining milestones

Use the [API contract](API-CONTRACT.md) for API work and the [product spec](SPEC.md) for scope. Ask before committing.

## M6 · Deploy on Fly

### PWA milestone 1 · Minimal mobile capture

- Make the app installable with a manifest, icons, and standalone display.
- Receive Android link/text shares, preview them, and explicitly save to `unsorted` in the last saved workspace.
- Keep failed drafts available for retry. No channel picker, files, offline saving, or custom install UI in this milestone.

### Deployment

- Add the explicitly requested operator reset at `/admin/reset`, protected by a separate secret and typed confirmation. Never wipe production data during implementation or verification.

- Serve the built React app from Hono with a browser-route fallback that preserves API errors.
- Add the Node 24 container and Fly configuration. Run one backend instance with SQLite on a Fly Volume at `/data/app.db`.
- Configure the private shared Sprite, OpenAI connector, and Tigris settings. Keep credentials in Fly secrets.
- Before submission, check the public workspace and agent flow on desktop and mobile, and confirm the database survives a redeploy.

## M7 · Submit to Hacksgiving

- Update the README with the live URL after deployment.
- Record a short demo covering a saved link, an agent reply, and how Threadmark uses Fly.
- Submit the repository, demo link, and project description through the Hacksgiving form.
