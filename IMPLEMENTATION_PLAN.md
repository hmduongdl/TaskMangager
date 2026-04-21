# 🚀 Song Phương Internal Management System - Implementation Plan

## ✅ Tình Trạng Hiện Tại
- ✅ NestJS Backend với PostgreSQL
- ✅ Authentication (JWT)
- ✅ Basic Task Management
- ✅ User Roles (RBAC foundation)
- ✅ Database connection resolved

## 📋 Lộ Trình Triển Khai

### Phase 1: Core Infrastructure (Week 1-2) 🔨

#### Cài đặt Dependencies
```bash
cd backend
npm install @nestjs/schedule multer jsonwebtoken @types/multer @types/jsonwebtoken
```

#### Database Migration
```bash
# Backup database hiện tại
pg_dump -U postgres -d task_manager > backup_$(date +%Y%m%d).sql

# Chạy schema mới
psql -U postgres -d task_manager -f docs/schema-v2.sql
```

#### Module Setup (Ưu tiên)
1. **FilesModule** - Chunked upload & signed URL
2. **ContentsModule** - CMS cho hướng dẫn
3. **NotificationsModule** - Real-time notifications
4. **TaskStateMachine** - Workflow control

### Phase 2: File Management System (Week 3-4) 📁

#### Core Features
- ✅ File upload với chunked support (files > 100MB)
- ✅ Folder hierarchy với permissions
- ✅ Signed URL sharing (time-limited)
- ✅ File type detection (PSD, Excel, Word, Images)
- ✅ Access control per department

#### Implementation Steps
1. Setup upload directory structure
2. Implement ChunkedUploadService
3. Create SignedUrlService
4. Build FilesController với validation
5. Add file metadata storage
6. Test với large PSD files

### Phase 3: Task Workflow Enhancement (Week 5) ⚡

#### State Machine Implementation
- ✅ Task transitions: TODO → IN_PROGRESS → REVIEW → DONE
- ✅ Role-based permissions cho mỗi transition
- ✅ Manager approval cho REVIEW → DONE
- ✅ Task assignment notifications

#### API Endpoints
```
PATCH /api/tasks/:id/status - Chuyển trạng thái
GET /api/tasks/available-transitions - Lấy actions có thể thực hiện
POST /api/tasks/:id/assign - Assign task
```

### Phase 4: Content Management System (Week 6) 📝

#### Features
- ✅ Bài viết hướng dẫn (Markdown support)
- ✅ Mẫu báo cáo (Templates)
- ✅ Full-text search
- ✅ Category organization
- ✅ Version control cho contents

#### Use Cases
- HR đăng quy định mới
- Design team chia sẻ guidelines
- Manager tạo mẫu báo cáo
- Search "quy trình thiết kế logo"

### Phase 5: Notification & Calendar (Week 7) 🔔

#### Notification Types
- Task assigned/completed
- File shared with you
- Deadline approaching (24h, 1 week)
- New content published
- System announcements

#### Scheduling Features
- Cron jobs cho deadline reminders
- Weekly progress reports
- Automated task follow-ups
- Calendar integration

### Phase 6: AI Bot Integration (Week 8-10) 🤖

#### Phase 6a: Basic Bot Framework
```bash
npm install openai @nestjs/websockets socket.io
```

#### Bot Capabilities V1
- "Nhắc tôi làm báo cáo vào 3h chiều"
- "Có task nào sắp due không?"
- "Tìm hướng dẫn thiết kế logo"
- "Ai đang làm project X?"

#### Phase 6b: Advanced AI Features
- Intent recognition from Vietnamese text
- Context-aware task suggestions
- Auto-generate task descriptions
- Smart deadline predictions

## 🛠️ Technical Implementation Details

### Chunked Upload Algorithm
```typescript
1. Frontend chia file thành chunks (5MB/chunk)
2. POST /files/upload/init → Tạo session + file record
3. Loop: Upload từng chunk → Update progress
4. POST /files/upload/complete → Merge chunks
5. File ready → Update status to 'ready'
```

### State Machine Validation
```typescript
// Example transition rules
const transitions = {
  'todo → in-progress': ['staff', 'manager'] + requiresAssignee,
  'review → done': ['manager', 'super_admin'] only,
  '* → cancelled': ['manager', 'super_admin'] only
}
```

### Access Control Logic
```typescript
file.access_level === 'department'
  ? user.department === file.owner.department
  : file.access_level === 'company'
  ? user.role !== 'guest'
  : true // public
```

## 🔒 Security Considerations

### File Upload Security
- Virus scanning (ClamAV integration)
- File type whitelist
- Size limits per role
- Signed URLs với expiration
- Access logging

### API Security
- Rate limiting per endpoint
- Input validation & sanitization
- SQL injection prevention
- XSS protection
- CSRF tokens

## 📊 Performance Optimizations

### Database Indexes
- ✅ Task queries: (assignee_id, status, due_date)
- ✅ File searches: (owner_id, folder_id, type)
- ✅ Full-text search: GIN index on contents
- ✅ Notification queries: (user_id, status, created_at)

### Caching Strategy
- Redis cho frequently accessed files
- CDN cho static assets
- Query result caching
- Session storage

## 📈 Monitoring & Analytics

### Key Metrics
- File upload success rate
- Average task completion time
- User activity patterns
- Storage usage per department
- API response times

### Logging
- File access logs (audit trail)
- Task state changes
- Failed upload attempts
- Authentication events

## 🚀 Deployment Strategy

### Development Environment
```bash
docker-compose up -d postgres redis
npm run start:dev
```

### Staging Environment
- Auto-deploy from `develop` branch
- Database migrations
- Integration tests
- Performance testing

### Production Deployment
- Blue-green deployment
- Database backup before deploy
- Health checks
- Rollback procedures

## 🎯 Success Metrics

### Week 4 Milestone
- [ ] Upload PSD files > 500MB successfully
- [ ] Share files với signed URLs
- [ ] Manager approve tasks từ REVIEW → DONE
- [ ] Search bài viết quy trình

### Week 8 Milestone
- [ ] Real-time notifications working
- [ ] Calendar hiển thị deadlines
- [ ] File permissions per department
- [ ] Content versioning

### Week 10 (Full System)
- [ ] AI Bot responses to basic queries
- [ ] Automated deadline reminders
- [ ] Complete audit trail
- [ ] Mobile-responsive UI

## 🎉 Next Steps

1. **Ngay bây giờ**: Chạy database migration
2. **Tuần tới**: Implement file upload module
3. **2 tuần**: Deploy staging environment
4. **1 tháng**: Full production system với AI Bot

---

**Contact:** admin@songphuong.vn
**Repository:** Private GitHub repo
**Documentation:** `/docs` folder
