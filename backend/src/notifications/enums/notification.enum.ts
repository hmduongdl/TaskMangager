export enum NotificationType {
    TASK_ASSIGNED = 'task_assigned',
    TASK_DUE_SOON = 'task_due_soon',
    TASK_OVERDUE = 'task_overdue',
    TASK_COMPLETED = 'task_completed',
    FILE_SHARED = 'file_shared',
    CONTENT_PUBLISHED = 'content_published',
    SYSTEM_ANNOUNCEMENT = 'system_announcement',
}

export enum NotificationStatus {
    UNREAD = 'unread',
    READ = 'read',
    ARCHIVED = 'archived',
}
