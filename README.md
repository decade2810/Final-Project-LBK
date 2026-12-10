# EduKanban — Final Project (LBK)

> **Tiếng Việt:** *Xây dựng nền tảng web Kanban cộng tác hỗ trợ quản lý nhóm đồ án và đánh giá mức độ đóng góp thành viên*  
> **Tiếng Anh:** *Collaborative Kanban Web Platform for Student Project Management and Member Contribution Evaluation*  
> **Sinh viên thực hiện:** Lê Bảo Khánh

---

## Tổng quan

**EduKanban** kế thừa sự trực quan, dễ dùng của mô hình bảng kéo thả Kanban như Trello, nhưng được thiết kế chuyên biệt cho quy trình làm đồ án/bài tập lớn của sinh viên đại học với các điểm nhấn chính:

* **Phân quyền học thuật 3 vai trò (`LEADER`, `MEMBER`, `MENTOR`):** Giảng viên hướng dẫn có chế độ giám sát bảng Kanban (chỉ xem để không làm rối việc nhóm) kèm quyền phê duyệt Mốc tiến độ và Báo cáo tuần.
* **Chấm điểm đóng góp minh bạch (`Contribution Score`):** Dựa trên độ khó (`Story Points`), tiến độ đúng hạn/trễ hạn (`1.0×` vs `0.7×`) và cơ chế **Trưởng nhóm xác nhận (`Verify`)** chống gian lận điểm ảo.
* **Quản lý Mốc tiến độ (`Milestone`) & Báo cáo tuần (`Weekly Progress Report`):** Tự động tính `% hoàn thành` theo mốc và tổng hợp báo cáo tuần 1-click để Giảng viên nhận xét trực tiếp.
* **Chuẩn hóa kỷ luật Kanban:** Tích hợp gốc **WIP Limit**, kéo thả tối ưu bằng **Fractional Indexing (`O(1)`)**, đồng bộ thời gian thực qua **Socket.IO** và Dashboard phân tích **Lead Time / Cycle Time / Workload**.

---

## Tech Stack (PERN + TypeScript)

| Tầng | Công nghệ |
| :--- | :--- |
| **Frontend** | React (Vite), TypeScript, TailwindCSS, shadcn/ui, `@dnd-kit`, TanStack Query, Recharts |
| **Backend** | Node.js, Express.js, TypeScript, Socket.IO, JWT Authentication & RBAC |
| **Database & Storage** | PostgreSQL (Neon), Prisma ORM (11 bảng), Cloudinary |
| **Triển khai** | Vercel (FE), Render (BE), Neon (PostgreSQL) |

---

## Cấu trúc thư mục

```text
Final-Project-LBK/
├── .gitignore
├── README.md
├── PROJECT_GUIDE.md                  # Tài liệu thiết kế, schema 11 bảng & lộ trình 12 tuần
├── Kanban Web Platform ...docx       # Tài liệu đề cương đồ án
├── prototype/                        # Bản mẫu chạy thử ý tưởng (FE & BE độc lập)
│   ├── frontend/
│   │   └── edukanban-prototype.html  # Giao diện tương tác mở trực tiếp trên trình duyệt
│   └── backend/                      # Express + TS + Socket.IO + JWT + Prisma schema
├── backend/                          # (Sẽ khởi tạo ở Giai đoạn 2 - PostgreSQL thật)
└── frontend/                         # (Sẽ khởi tạo ở Giai đoạn 3 - React Vite)
```

---

## Chạy thử bản Prototype

### 1. Giao diện mẫu (Frontend Prototype)
Mở trực tiếp file `prototype/frontend/edukanban-prototype.html` trên trình duyệt (Chrome/Edge) để trải nghiệm đầy đủ 3 vai trò, kéo thả cảnh báo WIP Limit, bấm Verify cộng điểm đóng góp và tạo báo cáo tuần.

### 2. Máy chủ mẫu (Backend Prototype)
```powershell
cd prototype/backend
npm install
npm run dev
```
Sau đó truy cập `http://localhost:4000` (xem thêm các lệnh test API chi tiết tại `prototype/backend/README.md`).

---

## Tài liệu hướng dẫn triển khai

Xem chi tiết kiến trúc hệ thống, thiết kế 11 bảng CSDL, công thức thuật toán và checklist lịch trình 12 tuần tại [PROJECT_GUIDE.md](./PROJECT_GUIDE.md).
