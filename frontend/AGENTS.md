# Frontend rules

The frontend subagent edits only `frontend/`. API behavior and types come from `../plan/API-CONTRACT.md`.

## Stack

- Vite, React 19, strict TypeScript, and React Router v7 in library mode
- Tailwind, shadcn/ui, Lucide icons, and Sonner
- TanStack Query for server state

## Structure

```
src/
  main.tsx           application mount
  app/               providers, router table and paths
  components/
    layout/          shared page shell and loading, empty and error states
    ui/              shadcn CLI primitives
  features/
    workspace/       landing, join, share route, and workspace shell
    channels/        channel navigation, creation, and route view
    messages/        channel messages, composers, and thread panel
  hooks/             generated shadcn support hooks
  lib/               shared HTTP client, ApiError, and utilities
  pages/             route fallback
  types/             API contract types
```

## Conventions

- Keep network calls in each feature's `api/` directory. Feature hooks call the API and own the TanStack Query keys and cache mutations. Pages and components consume hooks.
- Import other features only through their `index.ts` exports. Use the `@/` alias for shared and cross-feature imports.
- Keep pages thin, files small, and app components outside `components/ui/`. Use shadcn CLI to add or update those generated primitives. The generated Sidebar and Dialog are exempt from the internal file-size target because the registry ships each as a single file.
- Use Tailwind theme tokens and `cn()` for conditional classes. Provide loading, empty, and error states in every data view.
- Read the workspace key from the route. Keep the last usable key in localStorage for Continue. Keep the no-referrer policy.
- Use the shadcn Sidebar drawer below `md`. The thread panel takes over the channel pane on mobile.
- Vite proxies `/api` to `http://localhost:8787`. Validate changes with `npm run typecheck && npm run lint && npm run build`.
