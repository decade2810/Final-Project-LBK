# EduKanban — Final Project (LBK)

> **Project Title:** *Collaborative Kanban Web Platform for Student Project Management and Member Contribution Evaluation*  
> **Author:** Lê Bảo Khánh

---

## Overview

**EduKanban** inherits the intuitive drag-and-drop workflow of Trello while introducing purpose-built capabilities for university capstone and group coursework teams:

* **Academic 3-Role RBAC (`LEADER`, `MEMBER`, `MENTOR`):** Provides a dedicated supervisor role (`MENTOR`) with read-only board visibility (preventing accidental edits to student tasks) alongside exclusive approval rights for Milestones and Weekly Progress Reports.
* **Transparent Anti-Cheat Contribution Scoring (`Contribution Score`):** Calculates fair member contribution weights using task difficulty (`Story Points`), deadline timeliness (`1.0×` on-time vs. `0.7×` late), and a mandatory **Leader Verification (`Verify`)** step in the `Done` column to prevent point farming.
* **Milestone Tracking & Automated Weekly Reports:** Groups tasks into academic submission phases with automatic `% completion`, formal mentor review (`APPROVED` / `REVISION_NEEDED`), and 1-click weekly progress report aggregation.
* **True Kanban Engineering Discipline:** Native per-column **WIP Limits**, `O(1)` drag-and-drop ordering via **Fractional Indexing**, real-time synchronization over **Socket.IO**, and a built-in Kanban Analytics Dashboard (**Lead Time**, **Cycle Time**, **Workload**).

---

## Key Differences vs. Trello

| Feature / Capability | Trello (Standard) | EduKanban |
| :--- | :--- | :--- |
| Kanban Drag-and-Drop, Checklists, Comments, Attachments, Real-Time | Yes | Yes (`O(1)` Fractional Indexing) |
| Dedicated Academic Supervisor Role (`MENTOR`) | No | **Yes** (Read-only board + Milestone & Report approval) |
| Automated Member Contribution Evaluation (`Contribution Score`) | No | **Yes** (`Story Points` + timeliness + anti-cheat `Verify`) |
| Milestone Tracking & Formal Approval Workflow | No | **Yes** (`IN_PROGRESS → SUBMITTED → APPROVED / REVISION_NEEDED`) |
| Integrated Weekly Progress Report Generator | No | **Yes** (Auto-aggregated from board + mentor feedback) |
| Native Column `WIP Limit` Alerts | Third-party Power-Up | **Built-in** |
| Kanban Analytics (`Lead Time`, `Cycle Time`, `Workload`) | Paid / Limited | **Built-in & Free** |

---

## Tech Stack (PERN + TypeScript)

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React (Vite), TypeScript, TailwindCSS, shadcn/ui, `@dnd-kit`, TanStack Query, Recharts |
| **Backend** | Node.js, Express.js, TypeScript, Socket.IO, Zod, JWT Authentication & RBAC (Anti-IDOR) |
| **Database & Storage** | PostgreSQL (Neon), Prisma ORM (11 normalized tables), Cloudinary |
| **Deployment** | Vercel (Frontend), Render (Backend), Neon (PostgreSQL) |

---

## System Design Diagrams

Full UML Use Case diagrams, 11-table ERD, and DBML source are available in [`docs/usecase_and_erd.md`](./docs/usecase_and_erd.md) and [`docs/diagrams/`](./docs/diagrams/).

### General Use Case Diagram
![EduKanban General Use Case Diagram](./docs/diagrams/01_usecase_overview.png)

### Entity-Relationship Diagram (11 Normalized Tables)
![EduKanban ERD](./docs/diagrams/03_erd_edukanban.png)

---

## Repository Structure

```text
Final-Project-LBK/
├── .gitignore
├── README.md                         # Project overview & quick start (this file)
├── PROJECT_GUIDE.md                  # Full technical specification & 12-week roadmap
├── docs/
│   ├── usecase_and_erd.md            # UML Use Case specs, RBAC matrix & DBML schema
│   └── diagrams/                     # High-resolution PNG & SVG diagrams (Use Case & ERD)
├── prototype/                        # Standalone interactive FE & BE prototypes
│   ├── frontend/
│   │   └── edukanban-prototype.html  # Single-file interactive UI prototype
│   └── backend/                      # In-memory Express + TS + Socket.IO prototype
├── backend/                          # Official PERN Backend (Express + TS + Prisma + PostgreSQL)
└── frontend/                         # Official React (Vite) Frontend (Phase 3)
```

---

## Quick Start

### 1. Official Backend (`backend/`)
```powershell
cd backend
npm install
Copy-Item .env.example .env   # Fill in DATABASE_URL (PostgreSQL / Neon) & JWT_SECRET
npm run prisma:migrate -- --name init
npm run dev
```
Server runs at `http://localhost:5000` (health check: `GET /api/health`). See full API reference in [`backend/README.md`](./backend/README.md).

### 2. Interactive Prototype (`prototype/`)
* **Frontend Prototype:** Open `prototype/frontend/edukanban-prototype.html` directly in Chrome or Edge to explore all 3 roles (`Leader`, `Member`, `Mentor`), WIP Limit warnings, `Verify` contribution scoring, and Weekly Reports.
* **Backend Prototype (No DB required):**
  ```powershell
  cd prototype/backend
  npm install
  npm run dev
  ```
  Visit `http://localhost:4000` (see sample commands in [`prototype/backend/README.md`](./prototype/backend/README.md)).
