# Song Phương Internal Management System API

## 🚀 Tổng Quan

Hệ thống quản lý nội bộ toàn diện cho Song Phương với các tính năng:

- **Task Management** với State Machine
- **File Management** với Chunked Upload & Signed URL
- **Content Management System** (Bài viết, hướng dẫn, mẫu báo cáo)
- **Notification System** với AI Bot (tương lai)
- **Role-Based Access Control (RBAC)**
- **Calendar & Deadline Management**

## 🔐 Authentication

Tất cả API endpoints yêu cầu JWT token trong header:
```
Authorization: Bearer <jwt_token>
```

## 👥 User Roles & Permissions

| Role | Quyền hạn |
|------|-----------|
| `super_admin` | Toàn quyền hệ thống, quản lý user, cấu hình AI Bot |
| `manager` | Giao việc, duyệt task (review → done), quản lý file phòng ban |
| `staff` | Nhận việc, cập nhật tiến độ, upload/download file được phép |
| `guest` | Xem file public, task được assign trực tiếp |

## 📋 Task Management API

### Task State Machine
```
TODO → IN_PROGRESS → REVIEW → DONE
  ↓         ↓          ↓
CANCELLED ← ← ← ← ← ← ← ←
```

**State Transition Rules:**
- `TODO → IN_PROGRESS`: Staff/Manager (assignee)
- `IN_PROGRESS → REVIEW`: Staff/Manager (assignee)
- `REVIEW → DONE`: Manager+ only
- `REVIEW → IN_PROGRESS`: Manager+ (yêu cầu chỉnh sửa)
- `* → CANCELLED`: Manager+ only

### Endpoints

#### GET /api/tasks
Query tasks với filtering
```bash
GET /api/tasks?status=todo&assigneeId=uuid&projectId=uuid&priority=high
```

#### POST /api/tasks
Tạo task mới
```json
{
  "title": "Thiết kế banner cho campaign mùa hè",
  "description": "Tạo 3 variants banner với theme tropical",
  "projectId": "uuid",
  "assigneeId": "uuid",
  "priority": "high",
  "dueDate": "2026-05-01T00:00:00Z"
}
```

#### PATCH /api/tasks/:id/status
Chuyển trạng thái task (tuân theo State Machine)
```json
{
  "status": "review",
  "comment": "Đã hoàn thành design, cần review"
}
```

## 📁 File Management API

### Chunked Upload Workflow

#### 1. Initialize Upload
```bash
POST /api/files/upload/init
Content-Type: application/json

{
  "fileName": "design_final.psd",
  "totalSize": 2147483648,
  "chunkCount": 100,
  "folderId": "uuid"
}
```

Response:
```json
{
  "uploadSessionId": "uuid",
  "fileId": "uuid",
  "chunkUrls": ["url1", "url2", "..."]
}
```

#### 2. Upload Chunks
```bash
POST /api/files/upload/chunk
Content-Type: multipart/form-data

uploadSessionId: uuid
chunkIndex: 0
chunk: <binary_data>
```

#### 3. Complete Upload
```bash
POST /api/files/upload/complete
{
  "uploadSessionId": "uuid"
}
```

### File Sharing với Signed URLs

#### Generate Signed URL
```bash
POST /api/files/:id/share
{
  "expiresIn": 86400,  // 24 hours
  "accessType": "download",  // or "view"
  "allowPublic": true
}
```

Response:
```json
{
  "signedUrl": "https://api.songphuong.vn/files/shared/eyJhbGc...",
  "expiresAt": "2026-04-22T00:00:00Z"
}
```

#### Access Shared File
```bash
GET /files/shared/:token
# No authentication required for public shares
```

### Folder Management

#### Create Folder
```bash
POST /api/folders
{
  "name": "Design Assets Q2 2026",
  "parentId": "uuid",
  "accessLevel": "department"
}
```

## 📝 Content Management API

### Content Types
- `guide` - Hướng dẫn công việc
- `template` - Mẫu báo cáo
- `policy` - Chính sách công ty
- `news` - Tin tức nội bộ
- `faq` - Câu hỏi thường gặp

### Create Content
```bash
POST /api/contents
{
  "title": "Quy trình thiết kế logo mới",
  "content": "# Bước 1: Research...",  // Markdown
  "type": "guide",
  "categoryId": "uuid",
  "tags": ["design", "branding", "logo"],
  "status": "published"
}
```

### Search Content (Full-Text)
```bash
GET /api/contents/search?q=thiết kế logo&type=guide&limit=10
```

## 🔔 Notification System API

### Get Notifications
```bash
GET /api/notifications?status=unread&limit=20
```

### Mark as Read
```bash
PATCH /api/notifications/:id/read
```

### Notification Settings
```bash
PUT /api/notifications/settings
{
  "task_due_soon": {
    "emailEnabled": true,
    "pushEnabled": true,
    "reminderMinutes": 60
  }
}
```

## 📅 Calendar API

### Get Calendar Events
```bash
GET /api/calendar?start=2026-04-01&end=2026-04-30&type=tasks,deadlines
```

Response:
```json
{
  "events": [
    {
      "id": "uuid",
      "title": "Design Review Meeting",
      "type": "task",
      "status": "review",
      "start": "2026-04-25T10:00:00Z",
      "end": "2026-04-25T11:00:00Z",
      "assignee": {...},
      "project": {...}
    }
  ]
}
```

## 🤖 AI Bot Integration (Tương Lai)

### Bot Commands API
```bash
POST /api/bot/command
{
  "message": "Nhắc tôi làm báo cáo vào 3h chiều",
  "userId": "uuid"
}
```

### Bot Intent Recognition
```bash
POST /api/bot/intent
{
  "text": "Có task nào sắp due không?",
  "context": {...}
}
```

## 📊 Analytics & Reports API

### Task Performance
```bash
GET /api/reports/tasks?period=monthly&department=design
```

### File Usage Statistics
```bash
GET /api/reports/files?startDate=2026-04-01&endDate=2026-04-30
```

## 🚦 Rate Limiting

| Endpoint Type | Rate Limit |
|---------------|------------|
| Authentication | 5 req/min |
| File Upload | 10 req/min |
| General API | 100 req/min |
| Search API | 30 req/min |

## ❌ Error Codes

| Code | Description |
|------|-------------|
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Invalid/missing token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found |
| 409 | Conflict - Resource already exists |
| 413 | Payload Too Large - File size exceeded |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Internal Server Error |

## 🔧 Environment Variables

```bash
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=song_phuong_db

# JWT
JWT_SECRET=your-super-secret-key
JWT_EXPIRES_IN=7d

# File Storage
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=2147483648  # 2GB
FILE_SIGNING_SECRET=your-file-signing-key

# API
API_BASE_URL=https://api.songphuong.vn
PORT=3000

# AI (Future)
OPENAI_API_KEY=your-openai-key
AI_BOT_ENABLED=false
```

## 🚀 Deployment

### Production Checklist
- [ ] Set `DB_SYNCHRONIZE=false`
- [ ] Use strong JWT secrets
- [ ] Configure proper file storage (AWS S3/Cloudflare R2)
- [ ] Set up SSL certificates
- [ ] Configure rate limiting
- [ ] Set up monitoring & logging
- [ ] Database migrations
- [ ] Backup strategy

### Docker Deployment
```bash
# Build
docker build -t song-phuong-api .

# Run with external PostgreSQL
docker run -p 3000:3000 \
  -e DB_HOST=your-db-host \
  -e JWT_SECRET=your-secret \
  song-phuong-api
```
