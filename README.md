# TaskFlow — Real-Time Full-Stack Task Management App

TaskFlow is a modern, responsive full-stack task management web application built with **React**, **Tailwind CSS**, **Express**, **WebSockets**, and **SQLite** (`node:sqlite`). It supports secure user authentication, per-user authorization, full CRUD task workflows, multi-tab real-time synchronization, and seamless desktop/mobile usability.

---

## Key Features

- **Authentication & Per-User Authorization**
  - Register and sign in securely with `bcryptjs` password hashing and signed JWT tokens stored in `httpOnly` cookies (plus `Authorization: Bearer` support).
  - Strict ownership enforcement on every task endpoint (`401` when unauthenticated, `403` when accessing another user's task).
  - Clean onboarding: newly registered users start with an empty workspace (`0` tasks), while an optional **Instant Demo Workspace** lets visitors explore sample tasks right away.
- **Full Task CRUD & Views**
  - Create, read, edit, filter, search (`Ctrl+K` / `Cmd+K`), and delete tasks with title, description, status, priority (`Low`, `Medium`, `High`, `Urgent`), category, and due date.
  - **Kanban Board** with drag-and-drop column transitions (`To Do`, `In Progress`, `In Review`, `Done`) and a mobile column filter strip.
  - **Task List View** for rapid scanning and inline status updates.
  - **Workspace Analytics** showing status distribution, priority load, completion rate, and category breakdown.
- **Real-Time WebSocket Sync (`/ws`)**
  - Authenticated WebSocket hub broadcasts `task:created`, `task:updated`, and `task:deleted` events across all open tabs and devices for the signed-in user.
  - Live connection status and active tab count indicator (`Live Sync · N tabs`) with automatic reconnection and heartbeat checks.
- **Responsive Web & Mobile UI**
  - Adaptive sidebar navigation on desktop, slide-out drawer + sticky bottom navigation bar on mobile, bottom-sheet task modal, and dark/light theme toggle persisted in `localStorage`.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React |
| **Backend** | Node.js (v24+), Express 4, `cookie-parser` |
| **Real-Time** | WebSockets (`ws`) |
| **Database** | SQLite via Node.js built-in `node:sqlite` (`DatabaseSync`) |
| **Auth & Security** | `jsonwebtoken` (JWT), `bcryptjs` |
| **Testing** | Node.js built-in test runner (`node --test`) |

---

## Project Structure

```text
task_manager/
├── index.html                  # App entry HTML & Google Fonts
├── vite.config.js              # Vite + Tailwind v4 + dev proxy config
├── package.json                # Dependencies and npm scripts
├── server/
│   ├── index.js                # HTTP server entry point (localhost + LAN URLs)
│   ├── app.js                  # Express app, SPA static serving, /api/health
│   ├── db.js                   # SQLite schema (users, tasks) & indexes
│   ├── auth.js                 # JWT helpers, cookie config, requireAuth middleware
│   ├── ws.js                   # Authenticated /ws WebSocket server & heartbeat
│   └── routes/
│       ├── auth.js             # /api/auth/* (register, login, demo, logout, me)
│       └── tasks.js            # /api/tasks/* (CRUD + query filters + ownership)
├── src/
│   ├── main.jsx                # React root mount
│   ├── App.jsx                 # Workspace shell, views, drag-and-drop, WS client
│   ├── api.js                  # REST fetch wrapper & WebSocket URL helper
│   ├── constants.js            # Statuses, priorities, categories, date formatting
│   ├── index.css               # Theme variables, Tailwind import, scroll utilities
│   └── components/
│       ├── AuthScreen.jsx      # Sign In / Create Account / Demo split screen
│       ├── TaskCard.jsx        # Draggable Kanban card + mobile status selector
│       ├── TaskListView.jsx    # Responsive task table/list view
│       ├── AnalyticsView.jsx   # Status, priority, and category metrics
│       └── TaskModal.jsx       # Create/Edit task modal (mobile bottom-sheet)
└── tests/
    └── api.test.js             # Integration tests: auth, CRUD, 403 isolation, WS
```

---

## Getting Started

### Prerequisites
- **Node.js v22.5+ / v24+** (uses built-in `node:sqlite` — no native database compilation required)
- **npm**

### 1. Install Dependencies
```bash
npm install
```

### 2. Build & Start (Production Mode)
```bash
npm run build
npm start
```
The server starts on `http://localhost:3000` (and logs your local Wi-Fi/LAN IPv4 address for testing on mobile devices on the same network).

### 3. Development Mode (Hot Reload)
Run the backend and Vite frontend dev server in separate terminals:
```bash
# Terminal 1 — API + WebSocket server (port 3000)
npm run dev:server

# Terminal 2 — Vite dev server (port 5173, proxied to 3000)
npm run dev:client
```

### 4. Run Integration Tests
```bash
npm test
```

---

## Environment Variables

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `3000` | Port for the Express + WebSocket server |
| `JWT_SECRET` | Dev fallback string | Secret key used to sign/verify JWTs (set a strong secret in production) |
| `NODE_ENV` | `development` | Set to `production` to enable `Secure` flag on auth cookies (HTTPS) |

---

## API & WebSocket Reference

### Authentication (`/api/auth`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Create a new user account (starts with `0` tasks) |
| `POST` | `/api/auth/login` | Sign in with email and password |
| `POST` | `/api/auth/demo` | Sign in to the seeded demo account (`alex@taskflow.dev`) |
| `POST` | `/api/auth/logout` | Clear auth cookie |
| `GET` | `/api/auth/me` | Get the currently authenticated user |

### Tasks (`/api/tasks`) — *Authentication Required*
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/tasks` | List user tasks (supports `?status=`, `?priority=`, `?category=`, `?search=`) |
| `POST` | `/api/tasks` | Create a new task and broadcast `task:created` |
| `GET` | `/api/tasks/:id` | Fetch a single task (enforces ownership) |
| `PATCH` | `/api/tasks/:id` | Update task fields/status and broadcast `task:updated` |
| `DELETE` | `/api/tasks/:id` | Delete a task and broadcast `task:deleted` |

### Health & WebSockets
- `GET /api/health` — Returns `{ ok: true, service: "taskflow", time }`
- `WS /ws` — Authenticated via cookie or `?token=<jwt>`. Emits `connected`, `presence`, `task:created`, `task:updated`, and `task:deleted` JSON frames.
