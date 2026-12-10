# EduKanban — Backend Prototype (Node.js + Express + TypeScript + Socket.IO)

Bản **Backend Prototype** này cài đặt sẵn toàn bộ các luồng nghiệp vụ cốt lõi của đồ án để bạn chạy thử, đọc hiểu cấu trúc phân lớp và test API ngay trên máy mà **chưa cần cài PostgreSQL** (tạm lưu dữ liệu mẫu trong RAM, kèm sẵn file `prisma/schema.prisma` để nâng cấp lên PostgreSQL khi làm bản chính thức).

## 1. Cấu trúc thư mục

```text
edukanban-backend-prototype/
├── prisma/schema.prisma           # Thiết kế 11 bảng PostgreSQL chuẩn cho bản chính thức
└── src/
    ├── server.ts                  # Khởi chạy Express + Socket.IO (chia room theo projectId)
    ├── types/models.ts            # Các Interface TypeScript (User, Column, Task, Milestone...)
    ├── data/mockDb.ts             # Dữ liệu mẫu đồng bộ với bản Frontend Prototype
    ├── middlewares/
    │   └── auth.middleware.ts     # Xác thực JWT + RoleGuard chặn sai quyền (403 Forbidden)
    ├── services/
    │   ├── ordering.service.ts    # Thuật toán Fractional Indexing O(1) cho kéo thả thẻ
    │   └── contribution.service.ts# Công thức tính Điểm Đóng Góp + Lead Time + Cycle Time
    └── routes/                    # Các API REST theo từng chức năng
```

## 2. Cách chạy trên máy (30 giây)

Mở Terminal tại thư mục `edukanban-backend-prototype` và chạy:

```powershell
npm install
npm run dev
```

Mở trình duyệt vào `http://localhost:4000` sẽ thấy danh sách toàn bộ API và tài khoản demo.

## 3. Tài khoản demo

| Vai trò | Email | Mật khẩu |
| :--- | :--- | :--- |
| Trưởng nhóm (`LEADER`) | `leader@edukanban.vn` | `123456` |
| Thành viên (`MEMBER`) | `nam@edukanban.vn` | `123456` |
| Giảng viên (`MENTOR`) | `mentor@edukanban.vn` | `123456` |

## 4. Test nhanh các điểm nhấn kỹ thuật (PowerShell)

> Mẹo: Bạn có thể đăng nhập qua `POST /api/auth/login` lấy `accessToken` gửi vào header `Authorization: Bearer <token>`, **hoặc** dùng header test nhanh `x-demo-role: LEADER | MEMBER | MENTOR` của bản Prototype.

### ① Xem bảng Kanban (đã sắp xếp theo Fractional Indexing)
```powershell
Invoke-RestMethod -Uri "http://localhost:4000/api/projects/demo/board" -Headers @{"x-demo-role"="LEADER"}
```

### ② Test bảo mật RBAC — Thành viên cố tình tự Verify điểm (bị chặn 403!)
```powershell
Invoke-RestMethod -Method Patch -Uri "http://localhost:4000/api/tasks/EK-04/verify" -Headers @{"x-demo-role"="MEMBER"}
```

### ③ Trưởng nhóm bấm Verify thẻ `EK-04` rồi xem Điểm Đóng Góp tăng lên
```powershell
Invoke-RestMethod -Method Patch -Uri "http://localhost:4000/api/tasks/EK-04/verify" -Headers @{"x-demo-role"="LEADER"}
Invoke-RestMethod -Uri "http://localhost:4000/api/analytics/contribution" -Headers @{"x-demo-role"="MENTOR"}
```

### ④ Test kéo thẻ bằng Fractional Indexing + Cảnh báo vượt WIP Limit
```powershell
$body = @{ targetColumnId = "in_progress"; prevPosition = "a0"; nextPosition = "a1" } | ConvertTo-Json
Invoke-RestMethod -Method Patch -Uri "http://localhost:4000/api/tasks/EK-08/move" -Headers @{"x-demo-role"="LEADER"} -ContentType "application/json" -Body $body
```

### ⑤ Giảng viên phê duyệt Mốc tiến độ `m2`
```powershell
$body = @{ status = "APPROVED"; mentorFeedback = "Nhóm triển khai tốt phần API và phân quyền!" } | ConvertTo-Json
Invoke-RestMethod -Method Patch -Uri "http://localhost:4000/api/milestones/m2/review" -Headers @{"x-demo-role"="MENTOR"} -ContentType "application/json" -Body $body
```
