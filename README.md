# TaskFlow AI — AI-Powered Task & Productivity Management System

A full-stack, responsive task and productivity management web application built with **React.js**, **Node.js**, **Express.js**, and **MongoDB**. It upgrades the original static vanilla-JS todo app into a multi-user, authenticated productivity platform with statistics, search/filtering/sorting, subtasks, and AI-powered task assistance.

> The original static prototype files are preserved in `todolist-main/` for reference.

---

## Features

### Frontend (React + Vite)
- **Authentication UI**: Responsive Sign In and Create Account tabs with client-side validation, loading states, and inline error feedback.
- **Task Management Dashboard**: Create, view, edit, complete, and delete tasks via clean cards and a rich modal editor.
- **Rich Task Metadata**: Priority (`low`, `medium`, `high`, `urgent`), status (`todo`, `in_progress`, `completed`), deadlines (with overdue and 48-hour due-soon indicators), categories, and interactive subtasks.
- **Search, Filtering & Sorting**: Real-time debounced search across titles/descriptions/categories, filters for status, priority, category, and overdue-only tasks, plus ascending/descending sorting by created date, deadline, priority, title, or status.
- **Statistics & Progress**: Live summary cards (Total, In Progress, Completed, Overdue), animated overall completion progress bar, and per-category progress chips.
- **AI Dashboard Integration**:
  - **AI Generate Description**: Drafts an actionable task description and suggests category, priority, and time estimate.
  - **AI Break Into Steps**: Splits complex tasks into concrete checklist subtasks (from both the task modal and directly on task cards).
  - **AI Coach Insights Panel**: Analyzes active tasks, deadlines, and priorities to surface actionable focus suggestions.
- **UI States**: Skeleton loaders, spinner buttons, empty states with quick actions, delete confirmation modal, and error banners with retry actions.

### Backend (Node.js + Express + MongoDB)
- **RESTful API**: Modular routes, controllers, validators, middleware, and services.
- **Authentication & Authorization**: User registration and login with `bcryptjs` password hashing and stateless JWT (`Bearer`) protection on all private routes.
- **User Data Isolation**: Every task query, update, toggle, and deletion is scoped to `req.user._id`, preventing cross-user access.
- **MongoDB & Mongoose**: Indexed schemas for `User` and `Task` (with embedded `subtasks` subdocuments and `completedAt` lifecycle tracking).
- **Input Validation & Error Handling**: Request body and query validation with `zod` plus a centralized Express error middleware handling Mongoose, JWT, and operational errors consistently.
- **AI Service Layer**: Supports **OpenAI** (or OpenAI-compatible APIs) and **Google Gemini** via environment variables, plus a **clearly documented Mock AI Service** when no external API key is configured.

---

## Tech Stack

- **Frontend**: React 18, Vite, Lucide React Icons, Custom Responsive CSS
- **Backend**: Node.js (ESM), Express.js, Mongoose, Zod, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Helmet, CORS
- **Database**: MongoDB (with `mongodb-memory-server` support for automated tests & zero-setup evaluation)
- **Testing**: Node.js built-in test runner (`node:test`), Supertest, MongoMemoryServer

---

## Project Structure

```text
todolist-main/
├── client/                         # React + Vite frontend
│   ├── src/
│   │   ├── api/                    # Fetch wrapper & endpoint modules (auth, tasks, ai)
│   │   ├── components/
│   │   │   ├── auth/               # Login / Register UI
│   │   │   ├── common/             # Badges, ConfirmDialog
│   │   │   ├── dashboard/          # StatsOverview, AiInsightsPanel
│   │   │   ├── layout/             # Navbar
│   │   │   └── tasks/              # TaskToolbar, TaskList, TaskCard, TaskModal
│   │   ├── context/                # AuthContext for session management
│   │   └── styles/                 # Responsive design system CSS
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── server/                         # Node.js + Express backend
│   ├── src/
│   │   ├── config/                 # Environment config & MongoDB connection
│   │   ├── controllers/            # Auth, Task, and AI route handlers
│   │   ├── middleware/             # JWT auth, Zod validation, error handling
│   │   ├── models/                 # Mongoose User & Task schemas
│   │   ├── routes/                 # /api/auth, /api/tasks, /api/ai
│   │   ├── services/               # AI provider integration + documented Mock AI
│   │   ├── utils/                  # AppError & asyncHandler
│   │   ├── validators/             # Zod schemas for requests and queries
│   │   ├── app.js                  # Express app setup
│   │   └── server.js               # Server entry point
│   ├── tests/                      # Automated API integration tests
│   ├── .env.example
│   └── package.json
├── todolist-main/                  # Original static HTML/CSS/JS prototype
├── .gitignore
├── package.json                    # Root convenience scripts
└── README.md
```

---

## Installation & Setup

### Prerequisites
- **Node.js** v20+ (tested on Node v22)
- **npm** v10+
- **MongoDB** (local instance, MongoDB Atlas URI, or set `USE_IN_MEMORY_DB=true` for ephemeral local testing)

### 1. Install Dependencies
From the project root:
```bash
npm install
npm run install:all
```

### 2. Configure Environment Variables
Create `server/.env` from the example template:
```bash
cp server/.env.example server/.env
```
Edit `server/.env`:

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `5000` | Express API port |
| `NODE_ENV` | No | `development` | Environment (`development`, `production`, `test`) |
| `CLIENT_ORIGIN` | No | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |
| `MONGO_URI` | Yes* | `mongodb://127.0.0.1:27017/ai_task_manager` | MongoDB connection URI |
| `USE_IN_MEMORY_DB` | No | `false` | Set `true` to run an ephemeral in-memory MongoDB if MongoDB is not installed locally |
| `JWT_SECRET` | Yes (prod) | Ephemeral in dev | Secret key used to sign JWT tokens (never commit real secrets) |
| `JWT_EXPIRES_IN` | No | `7d` | JWT expiration duration |
| `AI_PROVIDER` | No | `mock` | `mock`, `openai`, or `gemini` |
| `AI_API_KEY` | No | `""` | API key for OpenAI/Gemini (when empty, Mock AI is used) |   
| `AI_MODEL` | No | `gpt-4o-mini` | Model name for the chosen AI provider |           
| `AI_BASE_URL` | No | `https://api.openai.com/v1` | Base URL for OpenAI-compatible providers |

Optionally create `client/.env` from `client/.env.example` if deploying the frontend separately from the Vite dev proxy.

### 3. Run the Application
Run both backend and frontend concurrently from the root:
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api`

Or run them separately:
```bash
npm run dev:server
npm run dev:client
```

### 4. Run Tests & Production Build
Run backend API integration tests:
```bash
npm test
```
Build the React frontend for production:
```bash
npm run build
```

---

## Database Schema & Relationships

The application uses **MongoDB** with **Mongoose** (`server/src/models/`). Each `Task` document belongs to a single `User` via an indexed `ObjectId` reference (`1:N` relationship), and stores actionable `subtasks` as embedded subdocuments.

```text
User (1) ──────< Task (N)
                    └── subtasks: [Subtask] (embedded)
```

### `User` Collection (`server/src/models/User.js`)
| Field | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated | Primary key |
| `name` | `String` | Required, trimmed, 2–80 chars | Display name |
| `email` | `String` | Required, unique, lowercase, valid email | Used for login |
| `password` | `String` | Required, min 6 chars, `select: false` | Hashed with `bcryptjs` (salt rounds: 10) |
| `createdAt` / `updatedAt` | `Date` | Auto-managed (`timestamps: true`) | Audit timestamps |

### `Task` Collection (`server/src/models/Task.js`)
| Field | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `_id` | `ObjectId` | Auto-generated | Primary key |
| `user` | `ObjectId` | Required, `ref: 'User'`, indexed | Owner ID (enforces user isolation) |
| `title` | `String` | Required, trimmed, 1–200 chars | Task title |
| `description` | `String` | Trimmed, max 2000 chars, default `""` | Optional / AI-generated description |
| `priority` | `String` | Enum `low`, `medium`, `high`, `urgent`; default `medium` | Task urgency |
| `status` | `String` | Enum `todo`, `in_progress`, `completed`; default `todo` | Workflow state |
| `category` | `String` | Trimmed, max 50 chars, default `"General"` | Task grouping tag |
| `deadline` | `Date \| null` | Default `null` | Optional due date |
| `subtasks` | `[Subtask]` | Default `[]` | Array of `{ _id, title (1–200), completed (bool) }` |
| `aiGenerated` | `Boolean` | Default `false` | Tracks whether AI assisted content |
| `aiSuggestions` | `[String]` | Default `[]` | Optional AI notes |
| `completedAt` | `Date \| null` | Auto-synced on `status` change | Timestamp when marked `completed` |
| `createdAt` / `updatedAt` | `Date` | Auto-managed (`timestamps: true`) | Audit timestamps |

**Indexes on `Task`**: `{ user: 1, status: 1 }`, `{ user: 1, priority: 1 }`, `{ user: 1, deadline: 1 }`, `{ user: 1, category: 1 }`.

---

## API Reference

All protected endpoints require the header:
```http
Authorization: Bearer <jwt_token>
```

Error responses follow a consistent JSON shape:
```json
{
  "success": false,
  "message": "Invalid request data",
  "details": [{ "field": "title", "message": "Task title is required" }]
}
```

### Health (`/api/health`)
- `GET /api/health` — Returns API status and active AI provider (`mock`, `openai`, or `gemini`).

### Auth (`/api/auth`)
- `POST /api/auth/register` — Register a new user (`{ name, email, password }`) → `201` `{ user, token }`
- `POST /api/auth/login` — Authenticate (`{ email, password }`) → `200` `{ user, token }`
- `GET /api/auth/me` — Fetch the authenticated user profile (protected) → `200` `{ user }`

### Tasks (`/api/tasks`, all protected)
- `GET /api/tasks` — List user tasks. Query params: `search`, `status` (`all|todo|in_progress|completed`), `priority` (`all|low|medium|high|urgent`), `category`, `overdue` (`true|false`), `sortBy` (`createdAt|deadline|priority|title|status`), `sortOrder` (`asc|desc`).
- `GET /api/tasks/stats` — Get aggregated counts (`total`, `completed`, `inProgress`, `todo`, `overdue`, `dueSoon`, `completionRate`, `byStatus`, `byPriority`, `categories`).
- `POST /api/tasks` — Create a new task (`{ title, description?, priority?, status?, category?, deadline?, subtasks? }`) → `201`.
- `GET /api/tasks/:id` — Get a single task owned by the current user → `200` (or `404` if missing/unowned).
- `PATCH /api/tasks/:id` (and `PUT /api/tasks/:id`) — Update task fields or subtasks → `200`.
- `PATCH /api/tasks/:id/subtasks/:subtaskId/toggle` — Toggle completion state of a subtask → `200`.
- `DELETE /api/tasks/:id` — Delete a task owned by the current user → `200`.

### AI Assistance (`/api/ai`, all protected)
- `POST /api/ai/generate-description` — Body `{ title, category?, priority?, context? }` → returns `{ description, suggestedCategory, suggestedPriority, estimatedMinutes, provider, isMock }`.
- `POST /api/ai/breakdown` — Body `{ title, description?, category? }` → returns `{ steps: [{ title, completed }], tips, provider, isMock }`.
- `GET /api/ai/insights` — Analyzes the authenticated user's tasks → returns `{ summary, suggestions, focusTaskId, provider, isMock }`.

---

## AI Tools & External APIs Used

- **External AI Provider Support (`server/src/services/aiService.js`)**:
  - **OpenAI Chat Completions API** (`AI_PROVIDER=openai`, configurable `AI_BASE_URL` and `AI_MODEL` such as `gpt-4o-mini`) via Node's native `fetch` with `AbortController` timeouts and structured JSON responses.
  - **Google Gemini REST API** (`AI_PROVIDER=gemini`, e.g., `gemini-2.0-flash`) via `generativelanguage.googleapis.com`.
- **Documented Mock AI Service (`AI_PROVIDER=mock` or unset `AI_API_KEY`)**:
  - When no external API key is supplied, the backend runs a deterministic, domain-aware Mock AI Service that infers categories/priorities from task keywords, generates structured descriptions and actionable step-by-step subtasks, and evaluates overdue/upcoming deadlines to produce dashboard coaching insights.
- **UI Icons & Fonts**: Lucide React (`lucide-react`) for vector icons and Google Fonts (`Inter`).

---

## Architecture & Technical Decisions

1. **JWT Bearer Authentication & Strict Ownership Scoping**:
   Stateless JWT tokens keep the REST API horizontally scalable and decoupled from server session stores. Every task endpoint queries by `{ _id, user: req.user._id }` so unauthorized cross-user access returns `404` without leaking resource existence.
2. **Schema Validation at the Boundary (`Zod` + `Mongoose`)**:
   Incoming request payloads and query strings are validated with Zod before reaching controllers, returning structured field-level `400` errors. Mongoose schemas enforce database-level constraints, password hashing (`bcryptjs` pre-save hook), and compound indexes on `(user, status)`, `(user, priority)`, `(user, deadline)`, and `(user, category)`.
3. **Provider-Agnostic AI Service with Documented Mock Fallback**:
   `server/src/services/aiService.js` isolates external AI calls behind a unified interface supporting OpenAI-compatible APIs and Google Gemini with `AbortController` timeouts and structured JSON output. When no external API key is present (`AI_PROVIDER=mock` or empty `AI_API_KEY`), a deterministic, domain-aware Mock AI Service provides realistic descriptions, step breakdowns, and dashboard insights so the app remains 100% testable without exposing or requiring paid keys.
4. **Custom Priority & Null-Last Deadline Sorting**:
   MongoDB alphabetical sorting treats `"high" < "low" < "medium" < "urgent"`, and places `null` deadlines first in ascending order. Sorting by semantic priority weight (`urgent > high > medium > low`) and placing unscheduled tasks (`deadline: null`) at the end ensures intuitive UX.
5. **Modular React State & Component Separation**:
   Authentication lives in `AuthContext` with automatic `401` session cleanup, API calls live in `client/src/api/*`, and UI components are split into focused, reusable modules (`StatsOverview`, `AiInsightsPanel`, `TaskToolbar`, `TaskList`, `TaskCard`, `TaskModal`, `ConfirmDialog`).

