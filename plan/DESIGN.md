# Design pass v3: Slack-style, professional (runs after the structural refactor)
 
Goal: make the working UI look like a polished, professional team-chat app in the style of Slack: dense but clean, calm, familiar. No big buttons, no outlines on everything, no hard shadows. Behavior and API do not change.
 
Use the same **patterns** as Slack (sidebar with channels, message rows with hover actions, thread panel, composer with a toolbar). Use our own colors, our own wordmark and no Slack assets or logos.
 
**Undo the v2 "sticker" styling first** (if it was applied): remove hard offset shadows, 2px borders on everything, uppercase button and label text, the Pop yellow accent, the mascot, and the Archivo and JetBrains Mono font packages. Keep Geist (already installed). Remove any unused CSS utilities and dependencies afterwards.
 
Wordmark: keep "Threadmark" in a single constant (`src/app/brand.ts`).
 
What makes it ours: agents feel like apps in the workspace. They appear in the sidebar, are mentioned with a proper autocomplete, and their replies carry a small "ran on a Sprite" footer.
 
---
 
## 1. Design tokens
 
Set as shadcn CSS variables in `src/index.css`. Do not hand-edit `components/ui` files.
 
### Color (light mode only)
| Token | Hex | Use |
|---|---|---|
| Sidebar | `#241B47` | sidebar background (deep indigo) |
| Sidebar text | `#D9D4EE` | channel names, secondary sidebar text |
| Sidebar hover | `rgba(255,255,255,0.08)` | hovered rows in the sidebar |
| Sidebar selected | `#6D4AFF` with white text | selected channel |
| Background | `#FFFFFF` | main area, thread panel |
| Muted | `#F7F7FA` | message hover, code blocks, composer toolbar |
| Border | `#E3E1EA` | 1px dividers and input borders |
| Text | `#1A1A1F` | primary text |
| Text muted | `#6B6878` | timestamps, secondary text |
| Primary | `#6D4AFF` | send button, primary buttons, focus ring |
| Link | `#5B3FD6` | links in messages |
| Agent badge | bg `#EEEAFF`, text `#4B2FC0` | the "Agent" badge and `@mention` chips |
| Success / Pending / Error | `#1F9D6B` / `#B7791F` / `#D6455D` | status colors in agent replies |
 
Contrast must meet WCAG AA for text on its background.
 
### Type
- **Geist** (already installed) for everything. Body 15px, line height 1.5. Meta text (timestamps, receipt) 12 to 13px. Channel header and page titles 18px, weight 600. Landing headline 48px, weight 700, tight tracking.
- Sentence case everywhere. No all-caps labels, no letter spacing tricks.
### Shape and depth
- Radius: 6px for avatars, rows, buttons and inputs; 8px for the composer, popovers and dialogs. Pills only for the reply count and badges.
- Borders are 1px `Border`. Shadows only on popovers, dropdowns and dialogs (soft, small). No shadows on messages, buttons or the composer.
---
 
## 2. Layout (desktop)
 
```
+----------------+------------------------------------------+-----------------+
| Threadmark       v |  # unsorted                       [share]|  Thread       x |
|                |------------------------------------------|  #unsorted      |
| v Channels   + |                                          |-----------------|
|  # unsorted    |  ------------- Today -------------       |  [Y] You  6:27  |
|  # reading     |  [Y] You  6:27 PM                        |      root text  |
|                |      https://example.com/...             |  --- 2 replies -|
| v Agents       |      [link unfurl]                       |  [R] reader APP |
|  (R) reader    |      (2 replies)                         |      summary... |
|                |  [R] reader  AGENT  6:28 PM              |      Ran on ... |
| Open on        |      summary text ...                    |                 |
| another device |      Ran on a Sprite · glm-5.3 · 3.8s    |                 |
|                |------------------------------------------|-----------------|
|                |  +------------------------------------+  |  +-----------+  |
|                |  | Message #unsorted                  |  |  | Reply...  |  |
|                |  | [@]                         [send] |  |  | [@]  [>]  |  |
|                |  +------------------------------------+  |  +-----------+  |
+----------------+------------------------------------------+-----------------+
```
- No top bar. The workspace name sits at the top of the sidebar (with a dropdown containing "Open on another device" and "Copy link").
- Sidebar 260px, collapsible sections "Channels" (with a `+` button) and "Agents" (lists registry agents; clicking one inserts `@name ` into the composer). Sidebar uses the shadcn `Sidebar` component and becomes a drawer on mobile.
- Channel header: `#` plus name, 18px semibold, 1px bottom border, share button on the right.
- Message area is full width of its column, content left aligned, with comfortable padding (20px). The list scrolls, the composer stays fixed at the bottom.
- Thread panel: 400px on the right, 1px left border, header "Thread" with the channel name below it in muted text and a close button. Slides in over about 160ms. Full screen on mobile. `Esc` closes it.
---
 
## 3. Components
 
**Message row**
- Avatar 36px (6px radius) on the left, then name (semibold) and time (muted, 12px), then the body.
- Consecutive messages from the same author within 5 minutes are grouped: no avatar or name, and the time appears in the left gutter on hover.
- Row hover: `Muted` background and a small hover toolbar at the top right (Reply in thread, Copy text) with a 1px border and 6px radius.
- Time format: `6:27 PM` today, `Yesterday 6:27 PM`, otherwise `Nov 24 6:27 PM`. Full date in a tooltip.
- Date dividers between days: a centered label ("Today", "Yesterday", "Nov 24") on a line.
- Reply summary under a message: "2 replies" in link color with a tiny avatar stack, hover shows "View thread".
- `@mentions` of known agents render as a chip (Agent badge colors).
**Link unfurl (no network fetch)**
If the body contains a URL, show it under the text as a card: 3px left bar in `Border`, the domain in muted small text, the URL in link color (truncated), opens in a new tab.
 
**Agent message**
- Avatar: a violet 36px square with a bot icon (lucide `Bot`), name `reader` semibold, a small "Agent" badge next to it, then the time.
- Body renders markdown (`react-markdown`, no raw HTML, links open in a new tab): paragraphs, lists, bold, inline code, links.
- Footer (only when the message has `meta`): small muted text with a small Sprite icon, "Ran on a Sprite · glm-5.3 · 3.8s". The Sprite name goes in a tooltip.
- States: **pending**: three shimmering skeleton lines plus "reader is reading..." with animated dots, `aria-live="polite"`. **error**: an error icon and the error text in the error color, nothing else. **done**: the body replaces the skeleton.
**Composer**
- Bordered box (1px, 8px radius), focus ring in Primary. Auto-growing textarea with the placeholder "Message #channel" (thread: "Reply...").
- Toolbar row under the text inside the box: an `@` button on the left (opens the agent list), and a send icon button on the right: Primary background when there is text, muted grey when empty (clearly disabled, not washed out).
- `Enter` sends, `Shift+Enter` adds a line.
- Typing `@` opens an autocomplete popover (shadcn `Popover` + `Command`): each row has the agent avatar, name and a one-line description. Arrow keys and Enter select, Esc closes.
**Empty and error states** (shared components in `components/layout`)
- Empty channel: centered icon, "This is the start of #unsorted." and "Paste a link or write a note. Mention @reader to have it summarized."
- Empty thread: "No replies yet."
- Load failure: "Couldn't load messages." with a "Try again" button. No apologies, no vague text.
- Loading: skeleton rows, not spinners.
**Buttons**: shadcn defaults (6px radius, sentence case). Primary violet, secondary outline, ghost for icon buttons.
 
---
 
## 4. Landing page (still the first impression)
- Clean and centered. Wordmark top left, "Join" ghost button top right.
- Headline (48px, 700): "Save links and notes. Ask agents to read them."
- Subline (18px, muted): "Keep everything in channels. Mention an agent to summarize, compare or sort what you saved, right where you saved it."
- Primary button "Create workspace". Under it a join field: "Have a link or code?" with an input and "Join" button. Show "Continue to your workspace" when a key is saved.
- Below: a framed preview of the app (a browser-style card with a 1px border and soft shadow) built from the **real** components with fixture data: a saved link and an `@reader` reply with the Sprite footer. It must reuse the app components so it never drifts.
- Footer: "Built on Fly Sprites."
---
 
## 5. Motion and quality
- Motion only as a response to an action: thread panel slide, popover and dialog fade, pending shimmer. No entrance animations, no scroll effects. Respect `prefers-reduced-motion`.
- Visible keyboard focus (Primary ring, 2px) on everything interactive. Full keyboard use of the composer, the `@` popover and the thread panel.
- Works at 375px: sidebar is a drawer (shadcn `Sheet`), thread is full screen, composer stays above the keyboard, hit targets at least 44px on touch.
- `aria-label` on icon buttons, `<title>` per page, favicon, keep `<meta name="referrer" content="no-referrer">`.
---
 
## 6. Tasks
1. Undo the v2 sticker styling and remove its unused fonts, utilities and components (see top).
2. Define the tokens above in `src/index.css`. Install `react-markdown`.
3. Add shadcn components with the CLI if missing: `sidebar`, `sheet`, `badge`, `skeleton`, `tooltip`, `textarea`, `avatar`, `popover`, `command`, `dropdown-menu`, `collapsible`.
4. Rebuild the sidebar (workspace dropdown, collapsible Channels and Agents sections), channel header, message list (rows, grouping, date dividers, hover toolbar, reply summary), thread panel and composer per sections 2 and 3.
5. Build `agent-message.tsx` (pending, done, error, footer), `link-unfurl.tsx`, `mention-chip.tsx`, `mention-picker.tsx`, and the shared empty, loading and error components.
6. Rebuild the landing page per section 4, with fixtures in `src/features/workspace/fixtures.ts`.
7. Add a dev-only route `/dev/preview` showing agent pending, done and error states, excluded from production builds.
8. Review at desktop and 375px widths and fix contrast, focus and overflow.
Constraints: no new network calls, no API changes, no behavior changes, no new state libraries.
 
## 7. Done when
- [ ] `npm run typecheck` and `npm run build` pass.
- [ ] The refactor click-through still works: create workspace, create channel, post a message, open a thread, reload, join from a pasted link.
- [ ] No hard shadows, no thick outlines on content, no uppercase labels anywhere.
- [ ] `/dev/preview` shows the agent pending, done (with footer) and error states.
- [ ] The `@` autocomplete works by keyboard and mouse.
- [ ] At 375px nothing overflows and the thread opens full screen.
- [ ] Screenshots of landing, channel, thread and `/dev/preview` (desktop and mobile) are saved to `plan/screenshots/` and listed in the report.
---
 
## Contract note (for M4, orchestrator updates `plan/API-CONTRACT.md`)
Add an optional field to `Message`: `meta: { sprite: string; model: string; durationMs: number } | null` (null for human messages and for agent messages that are pending or failed). The backend fills it when an agent run completes. Until then the UI hides the footer and uses fixtures.
 
## Addendum for the orchestrator prompt
Run this as **Phase D** with the frontend subagent (`frontend/` only), after Phase F. The backend subagent is not involved. Verify the "Done when" list yourself, including looking at the screenshots at both widths, before reporting.
 