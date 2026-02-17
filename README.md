# Real-Time-Task-Collaboration-Platform
Full-stack real-time task collaboration app (Trello-like) built with React, Node.js, MongoDB, and Socket.io. Users can create boards, lists, and tasks, assign members, drag-and-drop tasks, and see live updates across users. Includes JWT authentication, activity history, search, pagination, and documented setup with API and architecture.
# Task Collaboration Platform — Project Report & Documentation

A full-stack **real-time task collaboration application** (Trello-like) with boards, lists, drag-and-drop tasks, activity feed, and live updates via WebSockets.

---

## 1. Project Overview

| Item | Description |
|------|-------------|
| **Project name** | Task Collaboration Platform |
| **Type** | Full-stack web application (monorepo) |
| **Stack** | React (Vite), Node.js (Express), MongoDB, Socket.io |
| **Purpose** | Collaborative task and board management with real-time sync |

---

## 2. Features

- **Authentication** — Sign up, log in, JWT-based sessions
- **Boards** — Create and manage multiple boards (each owned by the user)
- **Lists** — Default columns (e.g. Todo, Doing, Done); add/rename lists per board
- **Tasks** — Create, edit, delete tasks; assign to users; drag-and-drop between lists (react-beautiful-dnd)
- **Activity feed** — Per-board activity log (task created/updated/deleted, etc.)
- **Real-time updates** — Socket.io: all viewers of a board see task changes instantly
- **User list** — List users for task assignment dropdown

---

## 3. Technology Stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React 18, Vite 5, React Router 6, Axios, socket.io-client, react-beautiful-dnd |
| **Backend** | Node.js, Express 4, Mongoose 8 |
| **Database** | MongoDB |
| **Real-time** | Socket.io (server + client) |
| **Auth** | JWT (jsonwebtoken), bcryptjs |
| **Dev** | npm workspaces, concurrently |

---

## 4. Prerequisites

- **Node.js** (v18+ recommended)
- **npm** (v7+ for workspaces)
- **MongoDB** running locally on `localhost:27017` or a remote URI

---

## 5. Setup & Run

### 5.1 One-click run (Windows)

1. Ensure **MongoDB** is running on `localhost:27017`.
2. From the project root, double-click **`run-all.bat`**.
3. Backend starts on **http://localhost:3001**, frontend on **http://localhost:5173**.
4. Open **http://localhost:5173** in a browser and sign up or log in.

This is the only batch file; it starts both backend and frontend together.

### 5.2 Manual setup

1. **MongoDB**  
   Start MongoDB (e.g. `mongod`) or set `MONGODB_URI` in `backend/.env` to your Atlas or other URI.

2. **Install dependencies** (from project root)
   ```bash
   npm install
   ```

3. **Backend environment**  
   Copy `backend/.env.example` to `backend/.env` and configure:
   - `MONGODB_URI` — default: `mongodb://localhost:27017/task-collab`
   - `JWT_SECRET` — any secret string for signing tokens
   - `PORT` — default: `3001`
   - Optional: `CORS_ORIGIN` — comma-separated origins (default allows localhost:5173 and 127.0.0.1:5173)

4. **Run both apps** (from project root)
   ```bash
   npm run dev
   ```
   - Backend: **http://localhost:3001**
   - Frontend: **http://localhost:5173**

5. **Frontend env (optional)**  
   The app uses the Vite proxy by default (no `VITE_API_URL`), so API calls go to `/api` and are proxied to the backend. For Socket.io, `frontend/.env` can set `VITE_SOCKET_URL=http://localhost:3001` (already configured).

---

## 6. Project Structure

```
task-collab-platform/
├── run-all.bat              # Single launcher: backend + frontend (Windows)
├── package.json             # Root workspace; "npm run dev" runs both
├── README.md                # This file
├── backend/
│   ├── config/
│   │   └── db.js            # MongoDB connection
│   ├── middleware/
│   │   └── auth.js          # JWT auth middleware
│   ├── models/
│   │   ├── User.js
│   │   ├── Board.js
│   │   ├── List.js
│   │   ├── Task.js
│   │   └── Activity.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── boards.js
│   │   ├── lists.js
│   │   ├── tasks.js
│   │   ├── activities.js
│   │   └── users.js
│   ├── services/
│   │   └── activity.js      # Activity logging
│   ├── server.js            # Express app + Socket.io + CORS
│   ├── .env.example
│   └── .env                 # Not committed; copy from .env.example
└── frontend/
    ├── src/
    │   ├── api.js           # Axios instance + API helpers
    │   ├── context/
    │   │   └── AuthContext.jsx
    │   ├── pages/
    │   │   ├── Login.jsx
    │   │   ├── Dashboard.jsx
    │   │   └── BoardPage.jsx
    │   ├── components/
    │   │   ├── TaskModal.jsx
    │   │   └── ActivityPanel.jsx
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── vite.config.js       # Dev server + /api proxy to backend
    └── .env                 # VITE_SOCKET_URL (optional)
```

---

## 7. Architecture Summary

- **Backend:** REST API (Express) + Socket.io on the same HTTP server. Protected routes use JWT via `Authorization: Bearer <token>`. MongoDB via Mongoose.
- **Frontend:** SPA (React + Vite). Auth state in `AuthContext`; token in `localStorage`. 401 responses trigger redirect to login. API base URL is `/api` in dev (Vite proxy to backend), avoiding CORS for API calls.
- **Real-time:** Clients emit `board:join` / `board:leave` with `boardId`. Server puts the socket in room `board-<boardId>` and emits `task:created`, `task:updated`, `task:deleted` to that room; frontend refetches tasks on these events.

---

## 8. Database Schema (Mongoose)

| Model    | Main fields |
|----------|-------------|
| User     | email, password (hashed), name |
| Board    | title, ownerId (ref User) |
| List     | title, boardId (ref Board), order |
| Task     | title, listId (ref List), boardId (ref Board), assignedTo (ref User), order |
| Activity | type, boardId, taskId, userId, userName, payload, createdAt |

---

## 9. REST API Reference

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST   | /auth/signup | No  | Body: email, password, name. Returns token + user. |
| POST   | /auth/login  | No  | Body: email, password. Returns token + user. |
| GET    | /auth/me     | Yes | Returns current user. |
| GET    | /boards      | Yes | List boards for current user. |
| POST   | /boards      | Yes | Body: title. Create board (+ default lists). |
| GET    | /boards/:id  | Yes | Board with lists. |
| POST   | /lists       | Yes | Body: title, boardId. Create list. |
| PUT    | /lists/:id   | Yes | Body: title. Rename list. |
| GET    | /tasks       | Yes | Query: boardId, listId, search, page, limit. |
| POST   | /tasks       | Yes | Body: title, listId, boardId. Create task. |
| PUT    | /tasks/:id   | Yes | Body: title, listId, assignedTo. Update task. |
| DELETE | /tasks/:id   | Yes | Delete task. |
| GET    | /activities  | Yes | Query: boardId, page, limit. Activity log. |
| GET    | /users       | Yes | List users (for assign dropdown). |

---

## 10. Real-Time (Socket.io)

- **Client:** `socket.emit('board:join', boardId)` when entering a board; `socket.emit('board:leave', boardId)` when leaving.
- **Server:** Adds socket to room `board-<boardId>`.
- **Server events (to room):** `task:created`, `task:updated`, `task:deleted` (payload includes task or taskId). Frontend listens and refetches task list so all viewers stay in sync.

---

## 11. Troubleshooting

| Issue | What to check |
|-------|----------------|
| "Cannot reach server" on login/signup | Backend must be running on port 3001. Run `run-all.bat` or `npm run dev` from root. Ensure no other process uses 3001. |
| Backend won’t start (EADDRINUSE) | Another process is using 3001. Stop it or change `PORT` in `backend/.env`. |
| Backend exits immediately | MongoDB connection failed. Ensure MongoDB is running and `MONGODB_URI` in `backend/.env` is correct. |
| CORS errors in browser | Backend allows `http://localhost:5173` and `http://127.0.0.1:5173`. Use one consistently. Restart backend after changing CORS. |

---

## 12. Report Summary

This project implements a **real-time task collaboration platform** with a React/Vite frontend and an Express/MongoDB backend, using Socket.io for live updates. It supports user auth, multiple boards and lists, drag-and-drop tasks, activity logging, and user assignment. A single **`run-all.bat`** script starts both backend and frontend for local development; the README and this report document setup, architecture, API, and troubleshooting for handover and maintenance.
