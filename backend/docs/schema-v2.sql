-- Song Phuong Task Manager - Complete Schema
-- Version: 2.0 - Enterprise File Management System

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- USERS & ROLES (Enhanced RBAC)
-- ============================================================

CREATE TYPE user_role AS ENUM (
    'super_admin',
    'manager',
    'staff',
    'guest'
);

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    avatar TEXT,
    role user_role DEFAULT 'staff',
    department VARCHAR(100),
    phone VARCHAR(20),
    is_active BOOLEAN DEFAULT true,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- PROJECTS (Existing, enhanced)
-- ============================================================

CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TASKS (Enhanced with State Machine)
-- ============================================================

CREATE TYPE task_status AS ENUM (
    'todo',
    'in-progress',
    'review',
    'done',
    'cancelled'
);

CREATE TYPE task_priority AS ENUM (
    'low',
    'medium',
    'high',
    'urgent'
);

CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status task_status DEFAULT 'todo',
    priority task_priority DEFAULT 'medium',
    due_date TIMESTAMPTZ,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    assignee_id UUID REFERENCES users(id) ON DELETE SET NULL,
    creator_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    estimated_hours INTEGER,
    actual_hours INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- FILE MANAGEMENT SYSTEM
-- ============================================================

CREATE TYPE file_type AS ENUM (
    'document',  -- pdf, doc, docx, xls, xlsx
    'image',     -- png, jpg, jpeg, webp, gif
    'design',    -- psd, ai, sketch, figma
    'archive',   -- zip, rar, 7z
    'video',     -- mp4, avi, mov
    'other'
);

CREATE TYPE file_status AS ENUM (
    'uploading',
    'processing',
    'ready',
    'failed'
);

CREATE TYPE access_level AS ENUM (
    'private',     -- Chỉ owner
    'department',  -- Cùng phòng ban
    'company',     -- Toàn công ty
    'public'       -- Share ra ngoài
);

-- Folders for file organization
CREATE TABLE folders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    parent_id UUID REFERENCES folders(id) ON DELETE CASCADE,
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    access_level access_level DEFAULT 'private',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Main files table
CREATE TABLE files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    original_name VARCHAR(500) NOT NULL,
    file_name VARCHAR(255) UNIQUE NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    size BIGINT NOT NULL,
    type file_type NOT NULL,
    status file_status DEFAULT 'uploading',
    access_level access_level DEFAULT 'private',
    folder_id UUID REFERENCES folders(id) ON DELETE CASCADE,
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    upload_session_id VARCHAR(255),
    download_count INTEGER DEFAULT 0,
    expires_at TIMESTAMPTZ,
    description TEXT,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chunked upload support
CREATE TABLE file_chunks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    file_id UUID NOT NULL REFERENCES files(id) ON DELETE CASCADE,
    chunk_index INTEGER NOT NULL,
    chunk_size INTEGER NOT NULL,
    chunk_path VARCHAR(500) NOT NULL,
    is_uploaded BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE(file_id, chunk_index)
);

-- ============================================================
-- CONTENT MANAGEMENT SYSTEM
-- ============================================================

CREATE TYPE content_type AS ENUM (
    'guide',     -- Hướng dẫn công việc
    'template',  -- Mẫu báo cáo
    'policy',    -- Chính sách, quy định
    'news',      -- Tin tức nội bộ
    'faq'        -- Câu hỏi thường gặp
);

CREATE TYPE content_status AS ENUM (
    'draft',
    'published',
    'archived'
);

-- Content categories for organization
CREATE TABLE content_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    slug VARCHAR(255) UNIQUE NOT NULL,
    parent_id UUID REFERENCES content_categories(id) ON DELETE CASCADE,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Main content table
CREATE TABLE contents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(500) NOT NULL,
    content TEXT NOT NULL,
    summary TEXT,
    type content_type NOT NULL,
    status content_status DEFAULT 'draft',
    category_id UUID REFERENCES content_categories(id) ON DELETE SET NULL,
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tags TEXT[], -- Array for search tags
    slug VARCHAR(500) UNIQUE NOT NULL,
    view_count INTEGER DEFAULT 0,
    is_pinned BOOLEAN DEFAULT false,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Full-text search index for contents
CREATE INDEX idx_contents_search ON contents USING gin(to_tsvector('english', title || ' ' || content || ' ' || array_to_string(tags, ' ')));

-- ============================================================
-- NOTIFICATION SYSTEM
-- ============================================================

CREATE TYPE notification_type AS ENUM (
    'task_assigned',
    'task_due_soon',
    'task_overdue',
    'task_completed',
    'file_shared',
    'content_published',
    'system_announcement'
);

CREATE TYPE notification_status AS ENUM (
    'unread',
    'read',
    'archived'
);

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type notification_type NOT NULL,
    title VARCHAR(500) NOT NULL,
    message TEXT NOT NULL,
    status notification_status DEFAULT 'unread',
    data JSONB,
    action_url VARCHAR(500),
    scheduled_at TIMESTAMPTZ,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notification settings per user
CREATE TABLE notification_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type notification_type NOT NULL,
    email_enabled BOOLEAN DEFAULT true,
    push_enabled BOOLEAN DEFAULT true,
    reminder_minutes INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    UNIQUE(user_id, type)
);

-- ============================================================
-- ADDITIONAL INDEXES FOR PERFORMANCE
-- ============================================================

-- Users
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_department ON users(department);

-- Tasks
CREATE INDEX idx_tasks_assignee ON tasks(assignee_id);
CREATE INDEX idx_tasks_project ON tasks(project_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_due_date ON tasks(due_date);
CREATE INDEX idx_tasks_creator ON tasks(creator_id);

-- Files
CREATE INDEX idx_files_owner ON files(owner_id);
CREATE INDEX idx_files_folder ON files(folder_id);
CREATE INDEX idx_files_type ON files(type);
CREATE INDEX idx_files_status ON files(status);
CREATE INDEX idx_files_access_level ON files(access_level);
CREATE INDEX idx_files_upload_session ON files(upload_session_id);

-- Notifications
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_status ON notifications(status);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_scheduled ON notifications(scheduled_at);

-- Contents
CREATE INDEX idx_contents_author ON contents(author_id);
CREATE INDEX idx_contents_category ON contents(category_id);
CREATE INDEX idx_contents_status ON contents(status);
CREATE INDEX idx_contents_type ON contents(type);
CREATE INDEX idx_contents_published ON contents(published_at);

-- ============================================================
-- SAMPLE DATA
-- ============================================================

-- Insert default admin user (password: admin123)
INSERT INTO users (email, password, full_name, role, department) VALUES
('admin@songphuong.vn', '$2b$10$8K1p3P3P3P3P3P3P3P3P3u', 'Admin Song Phương', 'super_admin', 'IT'),
('manager@songphuong.vn', '$2b$10$8K1p3P3P3P3P3P3P3P3P3u', 'Manager', 'manager', 'Operations'),
('staff@songphuong.vn', '$2b$10$8K1p3P3P3P3P3P3P3P3P3u', 'Nhân viên', 'staff', 'Design');

-- Insert sample content categories
INSERT INTO content_categories (name, slug, description) VALUES
('Hướng dẫn công việc', 'work-guides', 'Các hướng dẫn quy trình làm việc'),
('Mẫu báo cáo', 'report-templates', 'Các mẫu báo cáo tiêu chuẩn'),
('Chính sách công ty', 'company-policies', 'Các chính sách và quy định');

-- ============================================================
-- TRIGGERS FOR UPDATED_AT
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers to all tables with updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON tasks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_files_updated_at BEFORE UPDATE ON files FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_folders_updated_at BEFORE UPDATE ON folders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_contents_updated_at BEFORE UPDATE ON contents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_content_categories_updated_at BEFORE UPDATE ON content_categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON notifications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_notification_settings_updated_at BEFORE UPDATE ON notification_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
