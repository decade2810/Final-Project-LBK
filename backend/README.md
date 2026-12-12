# EduKanban — Official Backend (PERN + TypeScript)

The official backend service for **EduKanban**, built with a clean layered architecture (`Routes → Controllers → Schemas → Services`), **PostgreSQL + Prisma ORM (11 tables)**, **JWT Authentication**, **RBAC / Anti-IDOR guards**, **Fractional Indexing (`O(1)`)**, and **Socket.IO**.

## 1. Source Structure

```text
backend/
├── prisma/
│   └── schema.prisma             # Normalized 11-table PostgreSQL schema
├── src/
│   ├── config/
│   │   ├── env.ts                # Environment variable loader & validation
│   │   ├── prisma.ts             # PrismaClient singleton instance
│   │   └── socket.ts             # Socket.IO room broadcaster (per projectId)
│   ├── middlewares/
│   │   ├── auth.middleware.ts    # JWT authentication & RBAC / Anti-IDOR checks
│   │   └── error.middleware.ts   # Centralized error handler (AppError, Zod, Prisma)
│   ├── utils/
│   │   └── ordering.ts           # O(1) Fractional Indexing helper
│   ├── modules/
│   │   ├── auth/                 # Register, Login (bcryptjs + JWT), Profile (/me)
│   │   ├── projects/             # Project CRUD, invite codes, member roles, full board
│   │   ├── columns/              # Column CRUD, WIP Limits, Start/Done flags, O(1) reorder
│   │   └── tasks/                # Task CRUD, filters, drag-drop, Verify, Subtasks, Comments, Attachments
│   ├── app.ts                    # Express app & route mounting
│   └── server.ts                 # HTTP + Socket.IO server entry point
├── .env.example
├── package.json
└── tsconfig.json
```

## 2. Local Setup & Running

1. **Install dependencies:**
   ```powershell
   cd backend
   npm install
   ```
2. **Create `.env` from template:**
   ```powershell
   Copy-Item .env.example .env
   ```
   Open `.env` and fill in your PostgreSQL `DATABASE_URL` (e.g., from [Neon.tech](https://neon.tech) or a local PostgreSQL instance).
3. **Run database migrations (creates all 11 tables):**
   ```powershell
   npm run prisma:migrate -- --name init
   ```
   *(Optional: browse tables visually with `npm run prisma:studio`.)*
4. **Start the development server:**
   ```powershell
   npm run dev
   ```
   Verify server and database health at `http://localhost:5000/api/health`.

## 3. Implemented REST API Reference

### Auth & Health
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Check server uptime & PostgreSQL connectivity | Public |
| `POST` | `/api/auth/register` | Register a new account (`bcryptjs` + JWT) | Public |
| `POST` | `/api/auth/login` | Authenticate & receive `accessToken` | Public |
| `GET` / `PATCH` | `/api/auth/me` | View or update current user profile | Authenticated |

### Projects & Team Management
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/projects` | List all projects the current user belongs to | Authenticated |
| `POST` | `/api/projects` | Create project (auto-generates invite code & 4 default columns) | Authenticated |
| `POST` | `/api/projects/join` | Join an existing project via `inviteCode` (`MEMBER` / `MENTOR`) | Authenticated |
| `GET` | `/api/projects/:projectId` | Fetch full Kanban board, members, milestones & WIP flags | `LEADER`, `MEMBER`, `MENTOR` |
| `PATCH` / `DELETE` | `/api/projects/:projectId` | Update or delete project | `LEADER` |
| `PATCH` | `/api/projects/:projectId/members/:userId/role` | Update a member's project role | `LEADER` |
| `DELETE` | `/api/projects/:projectId/members/:userId` | Remove a member or leave project | `LEADER` / Self |

### Columns & Tasks (Kanban Core)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` / `PATCH` / `DELETE` | `/api/projects/:projectId/columns[/:columnId]` | Manage columns, WIP limits, Start/Done flags & `O(1)` order | `LEADER` |
| `GET` | `/api/projects/:projectId/tasks` | Filter tasks by keyword, assignee, milestone, priority, overdue | `LEADER`, `MEMBER`, `MENTOR` |
| `GET` | `/api/projects/:projectId/tasks/:taskId` | Fetch full task details (subtasks, attachments, comments, logs) | `LEADER`, `MEMBER`, `MENTOR` |
| `POST` / `PATCH` / `DELETE` | `/api/projects/:projectId/tasks[/:taskId]` | Create, update, or delete tasks | `LEADER`, `MEMBER` |
| `PATCH` | `/api/projects/:projectId/tasks/:taskId/move` | Drag-and-drop (`O(1)`), auto timestamps, WIP check & verify reset | `LEADER`, `MEMBER` |
| `PATCH` | `/api/projects/:projectId/tasks/:taskId/verify` | Anti-cheat completion verification (required for Contribution Score) | **`LEADER` only** |
| `POST` / `PATCH` / `DELETE` | `/api/projects/:projectId/tasks/:taskId/subtasks[/:subtaskId]` | Manage task checklist items | `LEADER`, `MEMBER` |
| `POST` / `DELETE` | `/api/projects/:projectId/tasks/:taskId/comments[/:commentId]` | Post or delete comments / mentor feedback | `LEADER`, `MEMBER`, `MENTOR` |
| `POST` / `DELETE` | `/api/projects/:projectId/tasks/:taskId/attachments[/:attachmentId]` | Attach or remove work evidence files/links | `LEADER`, `MEMBER` |
