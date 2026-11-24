# Frontend rules

Owner: frontend subagent. Edit only files inside `frontend/`. API behavior is defined in `../plan/API-CONTRACT.md`.

## Stack
- Vite + React 19 + TypeScript (strict)
- `react-router` v7 (library mode, `createBrowserRouter`)
- Tailwind CSS + shadcn/ui (components live in `src/components/ui`, generated with the shadcn CLI)
- TanStack Query for server state (polling via `refetchInterval`)
- `qrcode.react` for the share QR code
- `lucide-react` icons, `sonner` toasts
- No other state library, no CSS-in-JS

## Structure
```
frontend/
  package.json  tsconfig.json  vite.config.ts  index.html  components.json
  src/
    main.tsx            providers (QueryClient, RouterProvider, Toaster)
    router.tsx          all routes
    index.css           tailwind + shadcn tokens
    lib/
      api.ts            typed fetch client, one function per endpoint, throws ApiError
      types.ts          types copied from the contract (Message, Channel, AgentInfo)
      storage.ts        localStorage helpers for the saved workspace key (try/catch everything)
      utils.ts          cn() and small helpers (extract key from a pasted URL)
    components/
      ui/               shadcn components
      app-sidebar.tsx  message-list.tsx  message-item.tsx
      composer.tsx  thread-panel.tsx  share-panel.tsx
    hooks/
      use-workspace.ts  use-messages.ts  (TanStack Query hooks)
    pages/
      landing.tsx  join.tsx  workspace-layout.tsx  workspace-home.tsx
      channel.tsx  share.tsx  not-found.tsx
```

## Conventions
- The workspace key always comes from the URL (`useParams`). Never keep it only in memory.
- All network calls go through `lib/api.ts`. Components never call `fetch` directly.
- Every query shows loading, empty and error states.
- Polling: `refetchInterval: 2000` only while some message in view has `status === "pending"`, otherwise `false`.
- `index.html` includes `<meta name="referrer" content="no-referrer">`.
- Mobile first: sidebar becomes a drawer under `md`, thread panel becomes full screen.
- Dev: Vite proxy `/api` to `http://localhost:8787`. Scripts: `dev`, `build`, `typecheck`, `lint`.

## Never
- Invent endpoints or fields that are not in the contract.
- Store anything sensitive besides the workspace key in `localStorage`.
