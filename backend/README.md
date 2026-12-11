# EduKanban — Official Backend (PERN + TypeScript)

Backend chính thức cho đồ án **EduKanban** xây dựng theo mô hình phân lớp (`Routes → Controllers → Services`) kết hợp **PostgreSQL + Prisma ORM (11 bảng)**, **JWT Authentication**, **RBAC chống IDOR** và **Socket.IO**.

## 1. Cấu trúc mã nguồn

```text
backend/
├── prisma/
│   └── schema.prisma             # 11 bảng PostgreSQL chuẩn hóa
├── src/
│   ├── config/
│   │   ├── env.ts                # Đọc & quản lý biến môi trường
│   │   └── prisma.ts             # Kết nối PrismaClient (singleton)
│   ├── middlewares/
│   │   ├── auth.middleware.ts    # Xác thực JWT & kiểm tra quyền RBAC / chống IDOR
│   │   └── error.middleware.ts   # Xử lý lỗi tập trung (AppError, Zod, Prisma)
│   ├── modules/
│   │   └── auth/                 # Đăng ký, đăng nhập (bcrypt + JWT), xem/sửa hồ sơ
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
   Sau đó mở file `.env` và dán chuỗi `DATABASE_URL` từ PostgreSQL miễn phí trên [Neon.tech](https://neon.tech) (hoặc PostgreSQL cài sẵn trên máy).
3. **Tạo 11 bảng thật vào PostgreSQL:**
   ```powershell
   npm run prisma:migrate -- --name init
   ```
   *(Có thể mở giao diện xem bảng trực quan bằng `npm run prisma:studio`.)*
4. **Chạy server phát triển:**
   ```powershell
   npm run dev
   ```
   Truy cập `http://localhost:5000/api/health` để kiểm tra trạng thái server.

## 3. Các API hiện có (Module Auth)

| Method | Endpoint | Mô tả | Yêu cầu Token |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Kiểm tra trạng thái server & kết nối DB | Không |
| `POST` | `/api/auth/register` | Đăng ký tài khoản mới (`bcrypt` hash) | Không |
| `POST` | `/api/auth/login` | Đăng nhập & nhận `accessToken` (JWT) | Không |
| `GET` | `/api/auth/me` | Lấy thông tin người dùng hiện tại | Có (`Bearer`) |
| `PATCH` | `/api/auth/me` | Cập nhật họ tên, mã SV/GV, avatar | Có (`Bearer`) |
