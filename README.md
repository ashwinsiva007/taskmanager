# TaskFlow — Real-Time Task Management Application

A full-stack task management web application with JWT authentication, per-user authorization, full CRUD operations, SQLite persistence (`node:sqlite`), real-time WebSocket updates, and a responsive desktop/mobile UI.

## Key Features
- **Authentication & Authorization:** Register/Login with `bcryptjs` password hashing, `httpOnly` JWT cookies + Bearer token support, and strict per-user task ownership checks (`403` isolation).
- **Task CRUD & Organization:** Create, edit, delete, search, filter by priority/category, and drag-and-drop across Kanban columns (`To Do`, `In Progress`, `In Review`, `Done`), plus a Task List view and Workspace Analytics view.
- **Real-Time WebSocket Sync:** Authenticated `/ws` endpoint broadcasts `task:created`, `task:updated`, and `task:deleted` events live across open tabs and devices.
- **Responsive Design:** Adaptive layout with mobile bottom navigation, column filter strip, bottom-sheet modal, and dark/light theme toggle.

## Quick Start

```bash
npm install
npm run build
npm start
```

Open `http://localhost:3000` in your browser.

## Run Tests

```bash
npm test
```
