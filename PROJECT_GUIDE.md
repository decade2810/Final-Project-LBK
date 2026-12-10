# PROJECT GUIDE — EduKanban (Đồ Án Tốt Nghiệp)

Tài liệu tổng hợp toàn bộ ngữ cảnh, kiến trúc kỹ thuật, thiết kế cơ sở dữ liệu và lộ trình 12 tuần cho đồ án tốt nghiệp **EduKanban**.

---

## 1. Thông tin chung & Đề tài chốt

* **Sinh viên thực hiện:** Lê Bảo Khánh (làm cá nhân, thời gian thực hiện: 12 tuần / 3 tháng).
* **Tên đề tài (Tiếng Việt):** *Xây dựng nền tảng Kanban cộng tác hỗ trợ quản lý nhóm đồ án và đánh giá mức độ đóng góp thành viên*
* **Tên đề tài (Tiếng Anh):** *Collaborative Kanban Web Platform for Student Project Management and Member Contribution Evaluation*
* **Repository GitHub:** `https://github.com/decade2810/Final-Project-LBK.git`

---

## 2. Phân vai người dùng & Điểm khác biệt so với Trello

### 2.1. Ba vai trò gắn với môi trường đại học (RBAC)
1. **Trưởng nhóm (`LEADER`):** Tạo/quản trị dự án, tạo mã mời (`inviteCode`), cấu hình cột & `WIP Limit`, tạo và nộp `Milestone`, **xác nhận hoàn thành task (`Verify`)**, tổng hợp và nộp Báo cáo tuần.
2. **Thành viên (`MEMBER`):** Tạo/nhận task, kéo thả trạng thái, cập nhật checklist (`Subtask`), đính kèm minh chứng công việc (`Attachment`), bình luận trao đổi (`Comment`).
3. **Giảng viên hướng dẫn (`MENTOR`):** Xem bảng Kanban ở chế độ chỉ đọc (khóa kéo thả để tránh sửa nhầm việc sinh viên), xem Dashboard đóng góp thành viên, **phê duyệt / yêu cầu chỉnh sửa (`APPROVED` / `REVISION_NEEDED`)** và để lại nhận xét trên Milestone & Báo cáo tuần.

### 2.2. So sánh nhanh với Trello (Dùng cho Chương 1 & Slide bảo vệ)

| Tiêu chí / Tính năng | Trello (Bản tiêu chuẩn) | EduKanban |
| :--- | :--- | :--- |
| Kéo thả Kanban, Checklist, Comment, File, Real-time | Có | Có (tối ưu bằng Fractional Indexing `O(1)`) |
| Vai trò chuyên biệt cho Giảng viên (`MENTOR`) | Không | **Có** (chỉ xem bảng + duyệt Milestone & Báo cáo) |
| Chấm điểm đóng góp thành viên (`Contribution Score`) | Không | **Có** (`Story Points` + hạn chót + cơ chế `Verify`) |
| Quản lý Mốc tiến độ (`Milestone`) & Duyệt giai đoạn | Không | **Có** (`IN_PROGRESS → SUBMITTED → APPROVED/REVISION_NEEDED`) |
| Tổng hợp & nộp Báo cáo tiến độ tuần (`Weekly Report`) | Không | **Có** (tự gom từ bảng Kanban + GV phản hồi) |
| Giới hạn công việc mỗi cột (`WIP Limit`) | Phải cài Power-Up ngoài | **Tích hợp sẵn** (cảnh báo đỏ khi vượt ngưỡng) |
| Biểu đồ Kanban (`Cycle Time`, `Lead Time`, `Workload`) | Khóa ở gói trả phí / thiếu chỉ số | **Tích hợp sẵn, miễn phí** |

---

## 3. Tech Stack (PERN Stack + TypeScript)

Dùng thống nhất **TypeScript** cho cả Frontend và Backend để tái sử dụng kiểu dữ liệu, giảm lỗi runtime và khớp 100% với Prisma ORM.

* **Frontend:** React (Vite) + TypeScript, TailwindCSS + shadcn/ui, `@dnd-kit` (kéo thả), TanStack Query (cache + Optimistic UI), Recharts (biểu đồ).
* **Backend:** Node.js + Express.js + TypeScript (phân lớp `Routes → Controllers → Services`), Socket.IO (chia room theo `projectId`), JWT + `bcrypt` + Role/Ownership Middleware (chống IDOR).
* **Database & Lưu trữ:** PostgreSQL (host miễn phí trên Neon.tech), Prisma ORM, Cloudinary (upload ảnh đại diện & tệp minh chứng).
* **Triển khai (Deploy):** Vercel (Frontend) + Render (Backend) + Neon (PostgreSQL).

---

## 4. Nghiệp vụ & Thuật toán cốt lõi (Trọng tâm bảo vệ hội đồng)

1. **Công thức tính Điểm Đóng Góp (`Contribution Score`) & Chống gian lận:**
   * Điều kiện cộng điểm: Task phải nằm ở cột `Done` (`isDoneColumn = true`) **VÀ** được Trưởng nhóm xác nhận (`isVerified = true`). Nếu thẻ bị kéo ngược khỏi cột `Done`, hệ thống tự động đặt lại `isVerified = false`.
   * Quy đổi điểm:
     * Hoàn thành đúng hạn (`completedAt <= dueDate` hoặc không đặt hạn): `1.0 × storyPoints`
     * Hoàn thành trễ hạn (`completedAt > dueDate`): `0.7 × storyPoints`
   * Tỷ trọng đóng góp của thành viên $i$: `score(i) / tổng score toàn nhóm × 100%`.
2. **Tối ưu kéo thả bằng Fractional Indexing (`O(1)`):**
   * Lưu trường `position` dạng chuỗi (VD: `a0`, `a1`). Khi kéo thẻ vào giữa `a0` và `a1`, hệ thống sinh chuỗi trung gian `a0V` và chỉ `UPDATE` đúng **1 dòng** trong PostgreSQL thay vì cập nhật lại toàn bộ thẻ trong cột.
3. **Đo lường hiệu suất chuẩn Kanban:**
   * Tự động ghi `startedAt` khi thẻ lần đầu vào cột `isStartColumn` (VD: *In Progress*) và `completedAt` khi vào cột `isDoneColumn` (VD: *Done*).
   * **Lead Time:** trung bình `(completedAt - createdAt)`.
   * **Cycle Time:** trung bình `(completedAt - startedAt)`.
   * **Workload:** số lượng task đang mở (`!isDoneColumn`) theo từng thành viên.
4. **Bảo mật phân quyền & Chống IDOR:**
   * Mọi API liên quan đến Project/Column/Task đều kiểm tra người gọi JWT có tồn tại trong bảng `ProjectMember` của đúng `projectId` đó và có đúng `MemberRole` được phép hay không.

---

## 5. Thiết kế Cơ sở dữ liệu (11 bảng PostgreSQL — Prisma ORM)

File schema chuẩn đã có sẵn tại `prototype/backend/prisma/schema.prisma`:

1. `User` — Tài khoản sinh viên / giảng viên (`email`, `passwordHash`, `fullName`, `studentCode`, `avatarUrl`).
2. `Project` — Không gian nhóm đồ án (`title`, `description`, `inviteCode`, `startDate`, `endDate`, `createdById`).
3. `ProjectMember` — Liên kết thành viên & vai trò trong dự án (`projectId`, `userId`, `role: LEADER | MEMBER | MENTOR`, unique `[projectId, userId]`).
4. `Milestone` — Mốc tiến độ nộp bài (`title`, `dueDate`, `status`, `mentorFeedback`).
5. `Column` — Cột Kanban (`title`, `position`, `wipLimit`, `isStartColumn`, `isDoneColumn`).
6. `Task` — Thẻ công việc (`title`, `position`, `priority`, `storyPoints`, `dueDate`, `startedAt`, `completedAt`, `isVerified`, `assigneeId`, `verifiedById`, `milestoneId`).
7. `Subtask` — Danh sách việc con / Checklist.
8. `Attachment` — Minh chứng công việc (link Cloudinary, GitHub, PDF).
9. `Comment` — Bình luận trao đổi trong thẻ.
10. `ActivityLog` — Nhật ký hoạt động tự động của dự án.
11. `WeeklyReport` — Báo cáo tiến độ theo từng tuần (`weekNumber`, `content`, `status`, `mentorFeedback`).

---

## 6. Cấu trúc thư mục mục tiêu (Khi lên bản chính thức)

```text
Final-Project-LBK/
├── prototype/                  # Bản mẫu tham khảo (đã chạy thử & kiểm chứng luồng)
│   ├── frontend/               # edukanban-prototype.html
│   └── backend/                # Express + TS + Socket.IO (in-memory) + prisma/schema.prisma
├── backend/                    # Bản chính thức (Giai đoạn 2: PostgreSQL + Prisma thật)
│   ├── prisma/                 # schema.prisma, migrations/, seed.ts
│   └── src/
│       ├── config/             # prisma, socket, cloudinary
│       ├── middlewares/        # auth.middleware.ts, role.middleware.ts
│       ├── modules/            # auth, projects, columns, tasks, milestones, reports, analytics
│       └── server.ts
└── frontend/                   # Bản chính thức (Giai đoạn 3: React Vite + shadcn/ui)
    └── src/
        ├── components/         # ui/, kanban/, dashboard/
        ├── hooks/              # useAuth, useBoard, useSocket
        ├── pages/              # Login, Projects, BoardPage, Milestones, Reports, Analytics
        ├── services/           # Axios client & API functions
        └── stores/             # Auth & active project state
```

---

## 7. Lộ trình 12 tuần (Checklist theo dõi tiến độ)

### Giai đoạn 1: Học nền tảng cấp tốc & Thiết kế hệ thống (Tuần 1 – Tuần 2)
- [ ] **Tuần 1:** Học HTML, CSS Flexbox, JavaScript ES6+ (`map`, `filter`, `find`, `async/await`, `fetch`); nộp duyệt đề cương GVHD; dựng repo GitHub & đọc hiểu `prototype/backend`.
- [ ] **Tuần 2:** Học 5 khái niệm TypeScript cơ bản + 4 khái niệm React (`Component`, `Props`, `useState`, `useEffect`); tự làm mini Todo List nối API; vẽ sơ đồ Use Case + ERD; viết nháp **Chương 1** báo cáo.

### Giai đoạn 2: Xây dựng Backend & Database thật (Tuần 3 – Tuần 5)
- [ ] **Tuần 3:** Tạo DB PostgreSQL trên Neon.tech, chạy `prisma migrate dev` tạo 11 bảng; code Auth (`register`, `login`, `bcrypt`, `JWT`, `/me`) & Middleware phân quyền 3 vai trò chống IDOR.
- [ ] **Tuần 4:** Code API CRUD `Project` (mã mời `inviteCode`), `Column` (`wipLimit`, `isStartColumn`, `isDoneColumn`), `Task` (Subtask, Comment, Activity Log), kéo thả Fractional Indexing (`PATCH /tasks/:id/move`), upload minh chứng Cloudinary.
- [ ] **Tuần 5:** Code API `Verify` task, `Analytics` (Contribution Score, Lead/Cycle Time, Workload), `Milestone` (nộp & duyệt), `WeeklyReport` (tự tổng hợp & phản hồi); viết nháp **Chương 2** báo cáo.

### Giai đoạn 3: Xây dựng Giao diện React & Real-time (Tuần 6 – Tuần 9)
- [ ] **Tuần 6:** Khởi tạo `frontend/` (`React Vite + TS + Tailwind + shadcn/ui + TanStack Query`); làm Đăng nhập, Đăng ký, Hồ sơ, Danh sách dự án, khung Sidebar/Topbar ẩn hiện nút theo vai trò.
- [ ] **Tuần 7 (Mốc MVP Giữa kỳ):** Bảng Kanban kéo thả `@dnd-kit`, cảnh báo vượt `WIP Limit`, bộ lọc tìm kiếm, Modal Chi tiết Task đầy đủ (Checklist, Upload Cloudinary, Comment, Activity Log, nút Verify cho Leader).
- [ ] **Tuần 8:** Đồng bộ Real-time hai chiều bằng Socket.IO (theo `projectId`), trang Mốc tiến độ (`Milestone`) và trang Báo cáo tuần (`WeeklyReport`) tự tổng hợp 1-click.
- [ ] **Tuần 9 (Code Freeze):** Dashboard Đánh giá Đóng góp & Thống kê bằng Recharts; hoàn thiện UX (loading, toast, error handling); chốt tính năng không thêm mới.

### Giai đoạn 4: Kiểm thử, Deploy & Bảo vệ Đồ án (Tuần 10 – Tuần 12)
- [ ] **Tuần 10:** Kiểm thử chức năng & bảo mật RBAC/IDOR; viết `prisma/seed.ts` nạp dữ liệu mẫu chân thực (20–30 task); hoàn thiện **Chương 3 & Chương 4** báo cáo.
- [ ] **Tuần 11:** Deploy bản live lên Neon + Render + Vercel; kiểm tra trên máy khác/điện thoại; hoàn thiện **Chương 5** và chốt cuốn báo cáo với GVHD.
- [ ] **Tuần 12:** Làm 15–18 slide bảo vệ, soạn kịch bản demo 2 trình duyệt (7–8 phút), quay video demo dự phòng (~3 phút) và ôn câu hỏi hội đồng.

---

## 8. Quy trình Git hằng ngày

Mỗi khi hoàn thành một tính năng nhỏ:
```powershell
git add .
git commit -m "feat: mo ta ngan tinh nang vua lam"
git push
```

Quy ước tiền tố commit:
* `feat:` thêm tính năng mới
* `fix:` sửa lỗi
* `docs:` cập nhật tài liệu / README / báo cáo
* `chore:` cấu hình dự án, cài thư viện, dọn dẹp mã nguồn
