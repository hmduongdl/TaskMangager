# Task Management Backend (NestJS + PostgreSQL)

Backend API cho hệ thống quản lý công việc team, tập trung vào các module:
- Authentication: đăng ký, đăng nhập, lấy thông tin user hiện tại
- Projects: tạo, lấy danh sách, cập nhật, xóa dự án
- Tasks: tạo, lọc, cập nhật, xóa task theo project/assignee/status/priority

## 1. Data Model

### Bảng users
- id (uuid, PK)
- email (unique)
- password (hashed)
- full_name
- avatar
- role (admin/member)

### Bảng projects
- id (uuid, PK)
- name
- owner_id (FK -> users.id)

### Bảng tasks
- id (uuid, PK)
- title
- description
- status (todo/in-progress/done)
- priority (low/medium/high)
- due_date
- project_id (FK -> projects.id)
- assignee_id (FK -> users.id, nullable)

Quan hệ:
- One-to-Many: 1 project có nhiều task qua tasks.project_id
- Many-to-One: nhiều task có thể cùng assignee qua tasks.assignee_id

Schema SQL tham chiếu tại docs/schema.sql.

## 2. Cấu hình môi trường

Sao chép .env.example thành .env rồi chỉnh thông tin PostgreSQL.

## 3. Chạy dự án

```bash
npm install
npm run start:dev
```

Server chạy mặc định tại:
- http://localhost:3000/api

## 4. API chính

Auth:
- POST /api/auth/register
- POST /api/auth/login
- GET /api/auth/me (Bearer token)

Projects:
- POST /api/projects
- GET /api/projects?page=&limit=&sortBy=(name|id)&sortOrder=(ASC|DESC)
- GET /api/projects/:id
- PATCH /api/projects/:id
- DELETE /api/projects/:id

Tasks:
- POST /api/tasks
- GET /api/tasks?projectId=&assigneeId=&status=&priority=&page=&limit=&sortBy=(dueDate|title|status|priority)&sortOrder=(ASC|DESC)
- GET /api/tasks/:id
- PATCH /api/tasks/:id
- DELETE /api/tasks/:id
