# Task Manager Workspace

Workspace hiện được tổ chức theo hướng backend-first với NestJS + PostgreSQL.

## Cấu trúc

- backend: NestJS API cho Auth, Projects, Tasks
- html: mock giao diện tham khảo (bao gồm login)
- DESIGN.md: định hướng design system

## Chạy backend

```bash
cd backend
cp .env.example .env
npm install
npm run start:dev
```

API base URL:
- http://localhost:3000/api

Tài liệu backend chi tiết:
- backend/README.md

## Chạy frontend (Next.js App Router)

```bash
npm install
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000/api npm run dev -- -p 3001
```

Frontend routes chính:
- /login
- /dashboard
- /calendar
