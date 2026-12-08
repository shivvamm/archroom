# Archroom

AI floor-plan → 3D render app on React Router v7 (SPA mode) + Puter.js. No external API keys or servers.

## Setup

1. `npm install`
2. Deploy the worker: in the Puter dashboard (or via `puter.workers.create("archroom-worker", "lib/puter.worker.js")`), then copy the `https://<name>.puter.work` URL.
3. `cp .env.local.example .env.local` and set `VITE_PUTER_WORKER_URL`.
4. `npm run dev`

## Notes

- Sign in with Puter before uploading; the dropzone is disabled while signed out.
- `npm run typecheck` runs route typegen + `tsc`.
- Worker file is excluded from `tsconfig.json` (it runs in Puter's environment, where `router` is a global).
