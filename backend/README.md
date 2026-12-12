# EduKanban — Official Backend (PERN + TypeScript)

Backend chính thức cho đồ án **EduKanban** xây dựng theo mô hình phân lớp (`Routes → Controllers → Services`) kết hợp **PostgreSQL + Prisma ORM (11 bảng)**, **JWT Authentication**, **RBAC chống IDOR**, **Fractional Indexing (`O(1)`)** và **Socket.IO**.

## 1. Cấu trúc mã nguồn

```text
backend/
├── prisma/
│   └── schema.prisma             # 11 bảng PostgreSQL chuẩn hóa
├── src/
│   ├── config/
│   │   ├── env.ts                # Đọc & quản lý biến môi trường
│   │   ├── prisma.ts             # Kết nối PrismaClient (singleton)
│   │   └── socket.ts             # Socket.IO phát sự kiện theo room projectId
│   ├── middlewares/
│   │   ├── auth.middleware.ts    # Xác thực JWT & kiểm tra quyền RBAC / chống IDOR
│   │   └── error.middleware.ts   # Xử lý lỗi tập trung (AppError, Zod, Prisma)
│   ├── utils/
│   │   └── ordering.ts           # Thuật toán Fractional Indexing O(1)
│   ├── modules/
│   │   ├── auth/                 # Đăng ký, đăng nhập (bcrypt + JWT), xem/sửa hồ sơ
│   │   ├── projects/             # Dự án, mã mời inviteCode, vai trò thành viên, bảng Kanban
│   │   ├── columns/              # CRUD cột, WIP Limit, Start/Done, đổi vị trí cột
│   │   └── tasks/                # CRUD thẻ, lọc, kéo thả, Verify, Subtasks, Comments, Attachments
│   ├── app.ts                    # Cấu hình Express app & gắn các routes
│   └── server.ts                 # Khởi chạy HTTP + Socket.IO server
├── .env.example
├── package.json
└── tsconfig.json
```

## 2. Hướng dẫn cấu hình & chạy trên máy

1. **Cài đặt thư viện:**
   ```powershell
   cd backend
   npm install
   ```
2. **Tạo file `.env` từ mẫu:**
   ```powershell
   Copy-Item .env.example .env
   ```
   Mở file `.env` và dán chuỗi `DATABASE_URL` từ PostgreSQL miễn phí trên [Neon.tech](https://neon.tech) (hoặc PostgreSQL cài sẵn trên máy).
3. **Tạo 11 bảng thật vào PostgreSQL:**
   ```powershell
   npm run prisma:migrate -- --name init
   ```
   *(Mở giao diện xem dữ liệu trực quan bằng `npm run prisma:studio`.)*
4. **Chạy server phát triển:**
   ```powershell
   npm run dev
   ```
   Truy cập `http://localhost:5000/api/health` để kiểm tra trạng thái server & DB.

## 3. Danh sách API đã hoàn thiện

### Auth & Health
| Method | Endpoint | Mô tả | Quyền |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Kiểm tra server & kết nối DB | Công khai |
| `POST` | `/api/auth/register` | Đăng ký tài khoản (`bcryptjs` + JWT) | Công khai |
| `POST` | `/api/auth/login` | Đăng nhập nhận `accessToken` | Công khai |
| `GET` / `PATCH` | `/api/auth/me` | Xem / cập nhật hồ sơ cá nhân | Đã đăng nhập |

### Projects & Team
| Method | Endpoint | Mô tả | Quyền |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/projects` | Danh sách dự án tôi đang tham gia | Đã đăng nhập |
| `POST` | `/api/projects` | Tạo dự án mới (tự tạo 4 cột + mã mời) | Đã đăng nhập |
| `POST` | `/api/projects/join` | Tham gia dự án qua `inviteCode` | Đã đăng nhập |
| `GET` | `/api/projects/:projectId` | Lấy toàn bộ bảng Kanban + thành viên + WIP | `LEADER`, `MEMBER`, `MENTOR` |
| `PATCH` / `DELETE` | `/api/projects/:projectId` | Sửa / xóa dự án | `LEADER` |
| `PATCH` | `/api/projects/:projectId/members/:userId/role` | Đổi vai trò thành viên | `LEADER` |
| `DELETE` | `/api/projects/:projectId/members/:userId` | Xóa thành viên hoặc tự rời nhóm | `LEADER` / Chính mình |

### Columns & Tasks (Kanban Core)
| Method | Endpoint | Mô tả | Quyền |
| :--- | :--- | :--- | :--- |
| `POST` / `PATCH` / `DELETE` | `/api/projects/:projectId/columns[/:columnId]` | CRUD cột, cài `wipLimit`, đổi vị trí `O(1)` | `LEADER` |
| `GET` | `/api/projects/:projectId/tasks` | Lọc thẻ theo từ khóa, người làm, mốc, ưu tiên, quá hạn | `LEADER`, `MEMBER`, `MENTOR` |
| `GET` | `/api/projects/:projectId/tasks/:taskId` | Xem chi tiết thẻ (Checklist, Minh chứng, Comment, Log) | `LEADER`, `MEMBER`, `MENTOR` |
| `POST` / `PATCH` / `DELETE` | `/api/projects/:projectId/tasks[/:taskId]` | Tạo / sửa / xóa thẻ công việc | `LEADER`, `MEMBER` |
| `PATCH` | `/api/projects/:projectId/tasks/:taskId/move` | Kéo thả Fractional Indexing + tự ghi mốc thời gian + kiểm tra WIP | `LEADER`, `MEMBER` |
| `PATCH` | `/api/projects/:projectId/tasks/:taskId/verify` | Xác nhận hoàn thành chống gian lận điểm | **`LEADER`** |
| `POST` / `PATCH` / `DELETE` | `/api/projects/:projectId/tasks/:taskId/subtasks[/:subtaskId]` | Quản lý Checklist việc con | `LEADER`, `MEMBER` |
| `POST` / `DELETE` | `/api/projects/:projectId/tasks/:taskId/comments[/:commentId]` | Bình luận trao đổi / góp ý | `LEADER`, `MEMBER`, `MENTOR` |
| `POST` / `DELETE` | `/api/projects/:projectId/tasks/:taskId/attachments[/:attachmentId]` | Đính kèm tệp / link minh chứng | `LEADER`, `MEMBER` |
