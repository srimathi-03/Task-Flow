# TASKFLOW

TASKFLOW is a task management application built as a JavaScript monorepo. The
React/Vite client lives in `frontend/`; the Express API lives in `backend/`.

## Getting started

1. Install Node.js 20.19 or newer.
2. From the repository root, install dependencies with `npm install`.
3. Copy `.env.example` to `backend/.env` and set values when database-backed
   features are added. Never commit environment files.
4. Copy `frontend/.env.example` to `frontend/.env` if you need to override the
   API URL.
5. Run both development servers with `npm run dev`.

The client runs at `http://localhost:5173` and proxies `/api` requests to the
API at `http://localhost:5000`.

## Workspace commands

- `npm run dev` — start the frontend and API in watch mode.
- `npm run build` — build the frontend for production.
- `npm run lint` — lint the frontend.
- `npm test` — run backend tests.

The API currently exposes only a health check. Authentication, persistence, and
product features will be added in later development phases.
