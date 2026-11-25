# Refactor R2: UI polish after M4 (behavior-preserving except where noted)
 
Context: M0 to M4 work end to end (channels, messages, threads, agent replies). This pass fixes what looks rough in the current UI (see screenshot of the `#reading-list` channel with the Note Helper thread). It is mostly frontend, with one small backend task.
 
Style stays Slack-like and professional (see `plan/DESIGN.md` v3). No new dependencies except what is listed. No API changes except the optional `meta` field in section B1.
 
Work in two groups. Finish and verify **Must** before starting **Nice to have**. Commit once per group.
 
Baseline first: run `npm run typecheck && npm run build` in `frontend/` (and `npm test` in `backend/`), and click through once (post a link, open a thread, `@note-helper`). Repeat after each group.
 
---
 
## Group 1: Must (biggest demo impact)
 
### F1. Show each link once
Problem: a message that is just a URL shows the raw link and then an unfurl card repeating the same URL.
- If the body is only a URL, render **only** the card: favicon (first letter of the domain as a fallback, no network fetch), domain in semibold, path trimmed to one line with ellipsis, an open-in-new-tab icon. The whole card is a link.
- If the body has text around a URL, keep the text with the link inline, and show the card below it.
- Cards use the same left alignment in every state (see F5).
### F2. Footer on completed agent replies (needs B1)
- Under a `done` agent message, show a small muted line: Sprite icon + `Ran on a Sprite · <model> · <duration>` (example: `Ran on a Sprite · glm-5.3 · 3.8s`). Sprite name in a tooltip.
- Hide the footer if `meta` is missing (old messages).
### F3. Make agent output scannable
- Render agent bodies as markdown (`react-markdown`, no raw HTML, links open in a new tab): paragraphs, bullet lists, bold, inline code, links.
- Body text is the same size as human messages (15px). The thread panel must not use a larger font than the channel.
- Backend (see B2): ask for a one-line takeaway followed by 3 to 4 bullets.
### F4. Better failed state
- Replace the "Failed" label and long red paragraph with a compact error box: error icon, one short sentence (`The model stream ended early.`), and a **Retry** button.
- Retry re-runs the same agent on the same message (see B3). While retrying, the box becomes the pending state.
- Long technical errors go behind a "Details" toggle, collapsed by default.
### F5. Fix layout shift on hover
- The hovered row currently shifts the unfurl card about 20px to the right. Make the row padding and the card position identical in hover and non-hover states. Use an inset background or `outline` on hover that does not change layout.
- The hover toolbar must sit inside the row's top right corner and not cover the text.
### B1. Backend: agent run metadata
- Add optional `meta: { sprite: string; model: string; durationMs: number } | null` to `Message` in `plan/API-CONTRACT.md` and the frontend type. Store it with the agent message (a nullable JSON column) and fill it when a run completes. Null for human messages and for pending or failed runs.
- Add a migration or schema update that keeps existing rows working.
### B2. Backend: agent prompt
- Update the `note-helper` instructions: "Start with one sentence that states the main point. Then give 3 or 4 short bullets with the key details. Plain markdown only. No preamble."
### B3. Backend: retry
- Retry a failed run in one of two ways (pick the simpler one given the existing code): a new endpoint `POST /api/w/:key/messages/:messageId/retry` that re-runs the agent for that agent message and sets it back to `pending`; or reuse the existing mention flow with the original message text. Document the choice in the contract.
- Add **one automatic retry** inside the runner for transient model errors (stream ended early, timeout, 5xx). Only show `error` after the second attempt fails.
- Cover both with tests (runner mocked).
### Done when (Group 1)
- [ ] A URL-only message shows one card and no duplicate raw link.
- [ ] A finished agent reply shows the footer with model and duration, and renders bullets and bold correctly.
- [ ] A failed run shows the compact box, **Retry** works, and "Details" reveals the raw error.
- [ ] Hovering any message does not move any content.
- [ ] Typecheck, build and tests pass. Screenshots saved to `plan/screenshots/` (channel, thread with done reply, thread with failed reply).
---
 
## Group 2: Nice to have
 
### Messages and thread
- **Status labels:** remove the plain "Completed" text. Show status only for pending (shimmering skeleton + "<agent> is reading...", `aria-live="polite"`) and failed.
- **Badges:** keep only the "Agent" badge next to the name. Move the runtime ("Pi") into the footer or a tooltip.
- **Density:** reduce vertical gaps between text, card and reply count so about twice as many messages fit on screen. Keep 36px avatars.
- **Reply summary:** show small avatars of the participants (you and the agent) and `4 replies · Last reply 3:54 PM`. Hover shows "View thread".
- **Thread panel:** merge the "4 replies" label and the "Today" divider into one divider. Widen the panel to about 440px.
- **Date dividers:** center the label on a thin line ("Today", "Yesterday", "Nov 24").
- **Delete:** the trash icon appears only in the hover toolbar and asks for confirmation (shadcn `AlertDialog`) or offers an undo toast.
### Sidebar and header
- Hide the **Mock** agent unless `import.meta.env.DEV` is true.
- Hide **Notifications** and **Agent Library** if they do not work yet (or mark them disabled with a "Soon" tooltip). Prefer hiding for the demo.
- Give each agent a distinct avatar color and initial.
- Add tooltips to every icon button (channel header pencil and link, trash, copy, reply).
### Composer
- Add a small hint under the box: `Enter to send · Shift+Enter for a new line`, hidden on mobile.
- Add quick agent chips above the toolbar (`@note-helper`) that insert the mention at the cursor.
### Done when (Group 2)
- [ ] Each item above is visible in the running app, or explicitly noted as skipped with a reason.
- [ ] The 375px width check still passes (nothing overflows, thread is full screen).
- [ ] Typecheck and build pass. Updated screenshots in `plan/screenshots/`.
---
 
## Rules
- Frontend subagent edits only `frontend/`. Backend subagent edits only `backend/`. The orchestrator updates `plan/API-CONTRACT.md` for B1 and B3 **before** either subagent starts, so both build to the same contract.
- No new libraries except `react-markdown` (if not already installed) and shadcn `alert-dialog` and `tooltip` through the CLI.
- No behavior changes outside this list. If something looks wrong that is not listed, report it instead of fixing it silently.
- Verify before claiming done: run typecheck, tests and build, then look at the app and the screenshots yourself.
---
 
