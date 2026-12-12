# EduKanban — Backend Prototype (Node.js + Express + TypeScript + Socket.IO)

This standalone **Backend Prototype** demonstrates EduKanban's core workflows using in-memory sample data (`src/data/mockDb.ts`) so you can run and test APIs immediately **without setting up PostgreSQL**. It also includes the reference 11-table schema in `prisma/schema.prisma`.

## 1. Directory Structure

```text
prototype/backend/
├── prisma/schema.prisma            # Reference 11-table PostgreSQL schema
└── src/
    ├── server.ts                   # Express + Socket.IO server (room per projectId)
    ├── types/models.ts             # TypeScript interfaces (User, Column, Task, Milestone...)
    ├── data/mockDb.ts              # Sample data synced with the Frontend Prototype
    ├── middlewares/
    │   └── auth.middleware.ts      # JWT verification + RBAC guard (403 Forbidden)
    ├── services/
    │   ├── ordering.service.ts     # O(1) Fractional Indexing for drag-and-drop
    │   └── contribution.service.ts # Contribution Score, Lead Time & Cycle Time calculator
    └── routes/                     # Modular REST API routes
```

## 2. Quick Start

```powershell
cd prototype/backend
npm install
npm run dev
```

Open `http://localhost:4000` in your browser to view the available endpoints and demo accounts.

## 3. Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Team Lead (`LEADER`) | `leader@edukanban.vn` | `123456` |
| Student (`MEMBER`) | `nam@edukanban.vn` | `123456` |
| Supervisor (`MENTOR`) | `mentor@edukanban.vn` | `123456` |

## 4. Quick API Tests (PowerShell)

> Tip: Authenticate via `POST /api/auth/login` with `Authorization: Bearer <token>`, **or** pass the prototype test header `x-demo-role: LEADER | MEMBER | MENTOR`.

### 1. Fetch Kanban Board (ordered by Fractional Indexing)
```powershell
Invoke-RestMethod -Uri "http://localhost:4000/api/projects/demo/board" -Headers @{"x-demo-role"="LEADER"}
```

### 2. Test RBAC Protection — `MEMBER` attempting to self-verify (blocked with `403`)
```powershell
Invoke-RestMethod -Method Patch -Uri "http://localhost:4000/api/tasks/EK-04/verify" -Headers @{"x-demo-role"="MEMBER"}
```

### 3. `LEADER` verifies task `EK-04` and views updated Contribution Score
```powershell
Invoke-RestMethod -Method Patch -Uri "http://localhost:4000/api/tasks/EK-04/verify" -Headers @{"x-demo-role"="LEADER"}
Invoke-RestMethod -Uri "http://localhost:4000/api/analytics/contribution" -Headers @{"x-demo-role"="MENTOR"}
```

### 4. Test Fractional Indexing Move & WIP Limit Alert
```powershell
$body = @{ targetColumnId = "in_progress"; prevPosition = "a0"; nextPosition = "a1" } | ConvertTo-Json
Invoke-RestMethod -Method Patch -Uri "http://localhost:4000/api/tasks/EK-08/move" -Headers @{"x-demo-role"="LEADER"} -ContentType "application/json" -Body $body
```

### 5. `MENTOR` approves Milestone `m2`
```powershell
$body = @{ status = "APPROVED"; mentorFeedback = "Great API structure and role permissions!" } | ConvertTo-Json
Invoke-RestMethod -Method Patch -Uri "http://localhost:4000/api/milestones/m2/review" -Headers @{"x-demo-role"="MENTOR"} -ContentType "application/json" -Body $body
```
