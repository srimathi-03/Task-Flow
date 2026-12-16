# TASKFLOW

TASKFLOW is a full-stack task management workspace for organizing personal work,
tracking deadlines, and understanding progress. The React client uses a
MongoDB-backed Express API; all task data is private to the authenticated user.

## Features

- Email/password registration and login, JWT sessions, protected API routes, and
  editable user profiles.
- Create, edit, complete, reopen, search, filter, sort, and delete tasks.
- Task descriptions, priority, due dates, categories, custom tags, and an
  activity history.
- Overdue detection, upcoming-deadline reminders, and a month calendar with
  date-specific tasks.
- Dashboard totals and completion rate, weekly activity, and six-month
  statistics.
- Responsive dashboard navigation, dark/light theme preference, form
  validation, loading and empty states, confirmation prompts, and toast
  notifications.
- User-scoped MongoDB queries, hashed passwords, validated inputs, and
  environment-based secrets.

## Technologies

- **Client:** React 19, Vite, React Router, Axios, Recharts, Lucide
- **API:** Node.js, Express, Mongoose, MongoDB, JWT, bcryptjs
- **Tooling:** npm workspaces, ESLint, Node test runner

## Requirements

- Node.js 20.19 or newer and npm.
- MongoDB (local or hosted). The API will not start until it can connect.

## Local setup

From the repository root, enter the application directory:

```sh
cd TaskFlow
```

1. Install dependencies:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `backend/.env`. Set `MONGODB_URI` to your own MongoDB
   connection string and replace `JWT_SECRET` with a randomly generated secret
   of at least 32 characters. Keep `.env` private and out of version control.

3. Optionally copy `frontend/.env.example` to `frontend/.env` to override the
   API base URL. The default `/api` uses the Vite development proxy.

4. Start both applications:

   ```sh
   npm run dev
   ```

   The client is available at <http://localhost:5173> and the API at
   <http://localhost:5000>. Register a user account to create a private
   workspace.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | API port (default `5000`). |
| `MONGODB_URI` | Yes | MongoDB connection URI and database. |
| `JWT_SECRET` | Yes | Private signing secret, at least 32 characters. |
| `CLIENT_URL` | No | Allowed browser origin(s); comma-separated for multiple origins. Defaults to `http://localhost:5173`. |
| `VITE_API_URL` | No | Client API base URL, ending in `/api`; defaults to `/api`. |

Never commit actual credentials or replace the example placeholders with real
secrets. For deployment, provide environment variables through the hosting
provider's secret manager, configure MongoDB network access, and serve the app
over HTTPS.

## REST API

All responses use JSON except successful task deletion (`204 No Content`).
Protected endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | API health check. |
| `POST` | `/api/auth/register` | Register with `name`, `email`, and `password`. |
| `POST` | `/api/auth/login` | Sign in with `email` and `password`. |
| `GET` | `/api/auth/me` | Get the authenticated profile. |
| `PATCH` | `/api/auth/me` | Update profile `name` and `email`. |
| `GET` | `/api/tasks` | List tasks; supports `search`, `status`, `priority`, `category`, `from`, `to`, `sort`, `page`, and `limit`. |
| `GET` | `/api/tasks/categories` | List the authenticated user's task categories. |
| `POST` | `/api/tasks` | Create a task. |
| `GET` | `/api/tasks/summary` | Get dashboard counts and weekly/monthly activity. |
| `GET` | `/api/tasks/:id` | Get one of your tasks and its activity history. |
| `PATCH` | `/api/tasks/:id` | Update one of your tasks. |
| `DELETE` | `/api/tasks/:id` | Delete one of your tasks. |

Task status values are `pending`, `in-progress`, and `completed`; priorities
are `low`, `medium`, and `high`. The list endpoint returns `{ tasks,
pagination }`. The summary endpoint returns task counts, completion rate,
weekly/monthly activity, and category counts.

## Workspace commands

Run these commands from `TaskFlow/`:

- `npm run dev` — run Vite and the API together.
- `npm run build` — create the client production build in `frontend/dist`.
- `npm run lint` — lint the client.
- `npm test` — run backend unit tests.
- `npm start --workspace=@taskflow/api` — run the API in production mode after
  configuring its environment.
- `npm run preview --workspace=@taskflow/web` — preview the built client.

## Deployment

Build the client with `npm run build` and deploy `TaskFlow/frontend/dist` to a
static host. Deploy the API as a Node.js service with `MONGODB_URI`, `JWT_SECRET`,
`PORT`, and `CLIENT_URL` set in the host's environment. Set `VITE_API_URL` to
the public API base URL ending in `/api` before building the frontend. The
MongoDB deployment must allow connections from the API host. The `/api/health`
endpoint is available for service health checks.