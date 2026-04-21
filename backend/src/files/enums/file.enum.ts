export enum FileStatus {
    UPLOADING = 'uploading',
    PROCESSING = 'processing',
    READY = 'ready',
    FAILED = 'failed',
}

export enum FileType {
    DOCUMENT = 'document',  // pdf, doc, docx, xls, xlsx, ppt, pptx
    IMAGE = 'image',        // png, jpg, jpeg, webp, gif
    DESIGN = 'design',      // psd, ai, sketch, figma
    ARCHIVE = 'archive',    // zip, rar, 7z
    VIDEO = 'video',        // mp4, avi, mov
    OTHER = 'other',
}

export enum AccessLevel {
    PRIVATE = 'private',        // Chỉ owner
    DEPARTMENT = 'department',  // Cùng phòng ban
    COMPANY = 'company',       // Toàn công ty
    PUBLIC = 'public',         // Share ra ngoài
}
