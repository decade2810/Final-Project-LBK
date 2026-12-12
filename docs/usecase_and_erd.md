# Thiết Kế Sơ Đồ Use Case & ERD — Hệ Thống EduKanban

Tài liệu thiết kế chuẩn cho **Chương 3 (Phân tích và Thiết kế hệ thống)** của đồ án tốt nghiệp **EduKanban**, khớp 100% với lược đồ cơ sở dữ liệu tại [schema.prisma](file:///d:/Đồ%20án%20Tốt%20Nghiệp/backend/prisma/schema.prisma).

---

## Phần 1: Sơ Đồ Use Case Tổng Quát (3 Vai Trò Học Thuật)

Hệ thống có **3 tác nhân (Actor)** kế thừa từ người dùng đã xác thực (`User`), khác biệt rõ so với Trello nhờ tách riêng vai trò giám sát & phê duyệt cho **Giảng viên hướng dẫn (`MENTOR`)**.

```mermaid
flowchart LR
    U["User"]
    M["Member"]
    L["Leader"]
    GV["Mentor"]

    U --> M
    M --> L
    U --> GV

    subgraph EduKanban["EduKanban System"]
        UC1(["Register / Login / Manage Profile"])
        UC2(["Join Project via Invite Code"])
        UC3(["View Kanban Board & Search/Filter Tasks"])
        UC4(["Comment on Tasks"])
        UC5(["View Contribution & Analytics Dashboard"])

        UC6(["Create / Edit / Delete Tasks"])
        UC7(["Drag-and-Drop Tasks & Update Subtasks"])
        UC8(["Attach Work Evidence Files/Links"])

        UC9(["Create Project & Manage Members/Roles"])
        UC10(["Manage Kanban Columns & WIP Limits"])
        UC11(["Verify Completed Tasks"])
        UC12(["Create & Submit Milestones"])
        UC13(["Generate & Submit Weekly Reports"])

        UC14(["Review & Approve/Reject Milestones"])
        UC15(["Review & Comment on Weekly Reports"])
    end

    U --- UC1
    U --- UC2
    U --- UC3
    U --- UC4
    U --- UC5

    M --- UC6
    M --- UC7
    M --- UC8

    L --- UC9
    L --- UC10
    L --- UC11
    L --- UC12
    L --- UC13

    GV --- UC14
    GV --- UC15
```

> [!TIP]
> **Cách đọc mũi tên kế thừa (`-->`) khi trình bày trước hội đồng:**
> * `User --> Member` và `Member --> Leader`: **Member** kế thừa toàn bộ quyền cơ bản của `User` cộng thêm quyền thao tác thẻ; **Leader** kế thừa toàn bộ quyền của `Member` cộng thêm quyền quản trị cột, cài `WIP Limit`, bấm `Verify` và nộp Milestone/Weekly Report.
> * `User --> Mentor` *(tách nhánh riêng, KHÔNG kế thừa `Member`)*: **Mentor** chỉ xem bảng, bình luận và xem Dashboard — bị khóa quyền kéo thả/xóa thẻ để tránh làm rối việc sinh viên, đồng thời giữ 2 quyền độc quyền là duyệt Milestone và nhận xét Weekly Report.

### Role Permission Matrix (For Chapter 3 Report)

| Feature / Use Case | Member | Leader | Mentor |
| :--- | :---: | :---: | :---: |
| Register, Login & Manage Profile | Yes | Yes | Yes |
| Create Project, Manage Members & Configure WIP Limits | No | **Yes** | No |
| Join Project via Invite Code | Yes | Yes | Yes |
| View Kanban Board, Search/Filter & Comment on Tasks | Yes | Yes | Yes |
| Create / Edit / Delete / Drag-and-Drop Tasks, Subtasks & Attachments | Yes | Yes | **No (Read-only)** |
| **Verify Completed Tasks (Anti-Cheat Contribution Score)** | No | **Yes** | No |
| Create & Submit Milestones | No | **Yes** | No |
| **Approve / Request Revision on Milestones** | No | No | **Yes** |
| Generate & Submit Weekly Progress Reports | View | **Create & Submit** | **Review & Feedback** |
| View Contribution Score & Kanban Analytics Dashboard | Yes | Yes | Yes |

---

## Phần 2: Sơ Đồ Use Case Chi Tiết — 2 Luồng Nghiệp Vụ Điểm Nhấn

### 2.1. Real-Time Kanban Board & Anti-Cheat Contribution Scoring

```mermaid
flowchart LR
    M["Member / Leader"]
    L["Leader"]

    subgraph BoardFlow["Kanban Board & Contribution Subsystem"]
        UC_MOVE(["Drag-and-Drop Task Between Columns"])
        UC_FRAC(["Update Position via Fractional Indexing O(1)"])
        UC_WIP(["Trigger WIP Limit Exceeded Alert"])
        UC_TIME(["Auto-Record startedAt / completedAt"])
        UC_RESET(["Auto-Reset Verification When Leaving Done"])
        UC_SOCKET(["Broadcast Real-Time Sync via Socket.IO"])

        UC_VERIFY(["Verify Task in Done Column"])
        UC_SCORE(["Recalculate Contribution Score (1.0x / 0.7x)"])
    end

    M --- UC_MOVE
    UC_MOVE -. "include" .-> UC_FRAC
    UC_MOVE -. "include" .-> UC_SOCKET
    UC_MOVE -. "extend (when exceeding WIP)" .-> UC_WIP
    UC_MOVE -. "extend (entering Start/Done)" .-> UC_TIME
    UC_MOVE -. "extend (leaving Done column)" .-> UC_RESET

    L --- UC_VERIFY
    UC_VERIFY -. "include" .-> UC_SCORE
    UC_VERIFY -. "include" .-> UC_SOCKET
```

### 2.2. Milestone Approval & Weekly Progress Reporting (Students ↔ Mentor)

```mermaid
flowchart LR
    L["Leader"]
    GV["Mentor"]

    subgraph ReviewFlow["Milestone & Weekly Reporting Subsystem"]
        UC_M1(["Create Milestone & Link Tasks"])
        UC_M2(["Auto-Calculate Milestone Progress (%)"])
        UC_M3(["Submit Milestone for Review"])
        UC_M4(["Evaluate Milestone (Approved / Revision Needed)"])

        UC_R1(["Auto-Aggregate Weekly Progress Report"])
        UC_R2(["Edit & Submit Weekly Report"])
        UC_R3(["Provide Feedback & Mark as Reviewed"])
    end

    L --- UC_M1
    UC_M1 -. "include" .-> UC_M2
    L --- UC_M3
    GV --- UC_M4

    L --- UC_R1
    UC_R1 -. "include" .-> UC_R2
    GV --- UC_R3
```

---

## Phần 3: Sơ Đồ ERD Chuẩn Hóa (11 Bảng PostgreSQL)

Sơ đồ dưới đây thể hiện đầy đủ **11 thực thể (bảng)**, khóa chính (`PK`), khóa ngoại (`FK`), khóa duy nhất (`UK`) và bản số quan hệ (`1–N`, `0..1–N`) khớp hoàn toàn với `backend/prisma/schema.prisma`.

```mermaid
erDiagram
    USER {
        string id PK
        string email UK
        string passwordHash
        string fullName
        string studentCode
        string avatarUrl
        datetime createdAt
        datetime updatedAt
    }

    PROJECT {
        string id PK
        string title
        string description
        string inviteCode UK
        datetime startDate
        datetime endDate
        string createdById FK
        datetime createdAt
        datetime updatedAt
    }

    PROJECT_MEMBER {
        string id PK
        string projectId FK
        string userId FK
        enum role
        datetime joinedAt
    }

    MILESTONE {
        string id PK
        string projectId FK
        string title
        string description
        datetime dueDate
        enum status
        string mentorFeedback
        datetime createdAt
        datetime updatedAt
    }

    COLUMN {
        string id PK
        string projectId FK
        string title
        string position
        int wipLimit
        boolean isStartColumn
        boolean isDoneColumn
        datetime createdAt
    }

    TASK {
        string id PK
        string columnId FK
        string milestoneId FK
        string assigneeId FK
        string verifiedById FK
        string title
        string description
        string position
        enum priority
        int storyPoints
        datetime dueDate
        datetime startedAt
        datetime completedAt
        boolean isVerified
        datetime createdAt
        datetime updatedAt
    }

    SUBTASK {
        string id PK
        string taskId FK
        string title
        boolean isCompleted
        datetime createdAt
    }

    ATTACHMENT {
        string id PK
        string taskId FK
        string fileName
        string fileUrl
        string fileType
        datetime createdAt
    }

    COMMENT {
        string id PK
        string taskId FK
        string userId FK
        string content
        datetime createdAt
    }

    ACTIVITY_LOG {
        string id PK
        string projectId FK
        string taskId FK
        string userId FK
        string action
        datetime createdAt
    }

    WEEKLY_REPORT {
        string id PK
        string projectId FK
        string createdById FK
        int weekNumber
        string content
        enum status
        string mentorFeedback
        datetime createdAt
        datetime updatedAt
    }

    USER ||--o{ PROJECT : "tao du an"
    USER ||--o{ PROJECT_MEMBER : "tham gia"
    PROJECT ||--o{ PROJECT_MEMBER : "co thanh vien"

    PROJECT ||--o{ MILESTONE : "chia moc"
    PROJECT ||--o{ COLUMN : "gom cot"
    PROJECT ||--o{ ACTIVITY_LOG : "ghi nhat ky"
    PROJECT ||--o{ WEEKLY_REPORT : "luu bao cao"

    COLUMN ||--o{ TASK : "chua the"
    MILESTONE |o--o{ TASK : "gan vao moc"
    USER |o--o{ TASK : "phu trach"
    USER |o--o{ TASK : "xac nhan verify"

    TASK ||--o{ SUBTASK : "gom viec con"
    TASK ||--o{ ATTACHMENT : "dinh kem"
    TASK ||--o{ COMMENT : "co binh luan"
    TASK |o--o{ ACTIVITY_LOG : "lich su the"

    USER ||--o{ COMMENT : "viet binh luan"
    USER ||--o{ ACTIVITY_LOG : "thuc hien"
    USER ||--o{ WEEKLY_REPORT : "lap bao cao"
```

---

## Phần 4: Giải Thích Thiết Kế ERD (Trả Lời Hội Đồng Khi Bảo Vệ)

1. **Vì sao phải tách bảng trung gian `PROJECT_MEMBER` thay vì để cột `role` ngay trong bảng `USER`?**
   * Một sinh viên có thể tham gia **nhiều nhóm đồ án khác nhau** (quan hệ nhiều–nhiều `N–N` giữa `USER` và `PROJECT`): ở môn này bạn là `LEADER`, nhưng ở môn khác bạn lại là `MEMBER`.
   * Tách bảng `PROJECT_MEMBER` với ràng buộc duy nhất `@@unique([projectId, userId])` giúp 1 người giữ đúng 1 vai trò riêng biệt trong từng dự án, đồng thời là căn cứ để Middleware kiểm tra phân quyền chống lỗi truy cập chéo **IDOR**.
2. **Vì sao bảng `TASK` có tới 2 khóa ngoại trỏ về `USER` (`assigneeId` và `verifiedById`)?**
   * `assigneeId`: lưu sinh viên thực hiện thẻ công việc (người nhận điểm đóng góp).
   * `verifiedById`: lưu Trưởng nhóm đã bấm xác nhận hoàn thành thẻ đó — tạo dấu vết kiểm toán (audit trail) minh bạch để Giảng viên kiểm chứng.
3. **Vì sao xóa `Column` dùng `Cascade` nhưng xóa `Milestone` hoặc `User` lại dùng `SetNull` trên `Task`?**
   * Nếu xóa 1 `Milestone`, các thẻ `Task` thuộc mốc đó không bị mất oan mà chỉ đặt `milestoneId = null`.
   * Tương tự, nếu xóa 1 thẻ `Task`, nhật ký hoạt động `ActivityLog` vẫn giữ nguyên (`taskId = null`) để đảm bảo tính minh bạch lịch sử.
4. **Vì sao `position` trong `COLUMN` và `TASK` là kiểu `String` chứ không phải `Int`?**
   * Phục vụ thuật toán **Fractional Indexing** (`a0`, `a0V`, `a1`): khi kéo thả thẻ vào bất kỳ vị trí nào chỉ cần cập nhật đúng 1 dòng trong PostgreSQL (`O(1)`), không bị khóa bảng khi nhiều người kéo cùng lúc.

---

## Phần 5: Cách Tự Xuất Ảnh Nét Đưa Vào File Word Báo Cáo (Chương 3)

### Cách 1: Xuất ảnh ERD siêu đẹp bằng `dbdiagram.io` (Mất 30 giây)
Truy cập https://dbdiagram.io/d → dán nguyên đoạn mã **DBML** bên dưới vào cột bên trái → kéo sắp xếp các bảng cho đẹp → bấm **Export → Export to PNG / PDF** để dán vào Word!

```dbml
Enum MemberRole {
  LEADER
  MEMBER
  MENTOR
}

Enum MilestoneStatus {
  IN_PROGRESS
  SUBMITTED
  APPROVED
  REVISION_NEEDED
}

Enum TaskPriority {
  LOW
  MEDIUM
  HIGH
  URGENT
}

Enum ReportStatus {
  DRAFT
  SUBMITTED
  REVIEWED
}

Table User {
  id varchar [pk]
  email varchar [unique, not null]
  passwordHash varchar [not null]
  fullName varchar [not null]
  studentCode varchar
  avatarUrl varchar
  createdAt timestamp
  updatedAt timestamp
}

Table Project {
  id varchar [pk]
  title varchar [not null]
  description text
  inviteCode varchar [unique, not null]
  startDate timestamp
  endDate timestamp
  createdById varchar [not null, ref: > User.id]
  createdAt timestamp
  updatedAt timestamp
}

Table ProjectMember {
  id varchar [pk]
  projectId varchar [not null, ref: > Project.id]
  userId varchar [not null, ref: > User.id]
  role MemberRole [default: 'MEMBER']
  joinedAt timestamp

  Indexes {
    (projectId, userId) [unique]
  }
}

Table Milestone {
  id varchar [pk]
  projectId varchar [not null, ref: > Project.id]
  title varchar [not null]
  description text
  dueDate timestamp [not null]
  status MilestoneStatus [default: 'IN_PROGRESS']
  mentorFeedback text
  createdAt timestamp
  updatedAt timestamp
}

Table Column {
  id varchar [pk]
  projectId varchar [not null, ref: > Project.id]
  title varchar [not null]
  position varchar [not null]
  wipLimit int
  isStartColumn boolean [default: false]
  isDoneColumn boolean [default: false]
  createdAt timestamp
}

Table Task {
  id varchar [pk]
  columnId varchar [not null, ref: > Column.id]
  milestoneId varchar [ref: > Milestone.id]
  assigneeId varchar [ref: > User.id]
  verifiedById varchar [ref: > User.id]
  title varchar [not null]
  description text
  position varchar [not null]
  priority TaskPriority [default: 'MEDIUM']
  storyPoints int [default: 1]
  dueDate timestamp
  startedAt timestamp
  completedAt timestamp
  isVerified boolean [default: false]
  createdAt timestamp
  updatedAt timestamp
}

Table Subtask {
  id varchar [pk]
  taskId varchar [not null, ref: > Task.id]
  title varchar [not null]
  isCompleted boolean [default: false]
  createdAt timestamp
}

Table Attachment {
  id varchar [pk]
  taskId varchar [not null, ref: > Task.id]
  fileName varchar [not null]
  fileUrl varchar [not null]
  fileType varchar [not null]
  createdAt timestamp
}

Table Comment {
  id varchar [pk]
  taskId varchar [not null, ref: > Task.id]
  userId varchar [not null, ref: > User.id]
  content text [not null]
  createdAt timestamp
}

Table ActivityLog {
  id varchar [pk]
  projectId varchar [not null, ref: > Project.id]
  taskId varchar [ref: > Task.id]
  userId varchar [not null, ref: > User.id]
  action varchar [not null]
  createdAt timestamp
}

Table WeeklyReport {
  id varchar [pk]
  projectId varchar [not null, ref: > Project.id]
  createdById varchar [not null, ref: > User.id]
  weekNumber int [not null]
  content text [not null]
  status ReportStatus [default: 'DRAFT']
  mentorFeedback text
  createdAt timestamp
  updatedAt timestamp

  Indexes {
    (projectId, weekNumber) [unique]
  }
}
```

### Cách 2: Vẽ lại Sơ đồ Use Case chuẩn hình "người que" UML bằng `draw.io`
1. Mở https://app.diagrams.net (Draw.io — miễn phí, không cần cài).
2. Ở thanh bên trái bật nhóm hình **UML**:
   * Kéo hình **Actor (người que)** cho 4 tác nhân (`User`, `MEMBER`, `LEADER`, `MENTOR`).
   * Kéo hình **Rectangle lớn** làm khung hệ thống *EduKanban*.
   * Kéo hình **Ellipse (bầu dục)** cho từng Use Case giống hệt Phần 1 & Phần 2 ở trên.
   * Dùng mũi tên tam giác rỗng cho kế thừa (`User → MEMBER → LEADER`, `User → MENTOR`) và mũi tên nét đứt cho `<<include>>` / `<<extend>>`.
3. Chọn **File → Export as → PNG** (tích chọn **Transparent Background** và phóng đại **200%**) để chèn vào Word cực sắc nét!
