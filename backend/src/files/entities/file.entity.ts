import {
    Column,
    CreateDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    OneToMany,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { AccessLevel, FileStatus, FileType } from '../enums/file.enum';

@Entity({ name: 'files' })
export class File {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 500 })
    originalName: string;

    @Column({ type: 'varchar', length: 255, unique: true })
    fileName: string; // Tên file hệ thống (hash)

    @Column({ type: 'varchar', length: 500 })
    filePath: string; // Đường dẫn lưu trữ

    @Column({ type: 'varchar', length: 100 })
    mimeType: string;

    @Column({ type: 'bigint' })
    size: number; // bytes

    @Column({ type: 'enum', enum: FileType })
    type: FileType;

    @Column({ type: 'enum', enum: FileStatus, default: FileStatus.UPLOADING })
    status: FileStatus;

    @Column({ type: 'enum', enum: AccessLevel, default: AccessLevel.PRIVATE })
    accessLevel: AccessLevel;

    @Column({ name: 'folder_id', type: 'uuid', nullable: true })
    folderId: string | null;

    @Column({ name: 'owner_id', type: 'uuid' })
    ownerId: string;

    @Column({ name: 'upload_session_id', type: 'varchar', length: 255, nullable: true })
    uploadSessionId: string | null; // Cho chunked upload

    @Column({ type: 'int', default: 0 })
    downloadCount: number;

    @Column({ type: 'timestamptz', nullable: true })
    expiresAt: Date | null; // Cho signed URL

    @Column({ type: 'text', nullable: true })
    description: string | null;

    @Column({ type: 'json', nullable: true })
    metadata: any; // Lưu thông tin thêm (dimensions, duration, etc.)

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @ManyToOne(() => User, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'owner_id' })
    owner: User;

    @ManyToOne(() => Folder, { nullable: true, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'folder_id' })
    folder: Folder | null;

    @OneToMany(() => FileChunk, (chunk) => chunk.file)
    chunks: FileChunk[];
}

@Entity({ name: 'folders' })
export class Folder {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 255 })
    name: string;

    @Column({ type: 'text', nullable: true })
    description: string | null;

    @Column({ name: 'parent_id', type: 'uuid', nullable: true })
    parentId: string | null;

    @Column({ name: 'owner_id', type: 'uuid' })
    ownerId: string;

    @Column({ type: 'enum', enum: AccessLevel, default: AccessLevel.PRIVATE })
    accessLevel: AccessLevel;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @ManyToOne(() => User, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'owner_id' })
    owner: User;

    @ManyToOne(() => Folder, { nullable: true, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'parent_id' })
    parent: Folder | null;

    @OneToMany(() => Folder, (folder) => folder.parent)
    children: Folder[];

    @OneToMany(() => File, (file) => file.folder)
    files: File[];
}

@Entity({ name: 'file_chunks' })
export class FileChunk {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'file_id', type: 'uuid' })
    fileId: string;

    @Column({ type: 'int' })
    chunkIndex: number;

    @Column({ type: 'int' })
    chunkSize: number;

    @Column({ type: 'varchar', length: 500 })
    chunkPath: string;

    @Column({ type: 'boolean', default: false })
    isUploaded: boolean;

    @CreateDateColumn()
    createdAt: Date;

    @ManyToOne(() => File, (file) => file.chunks, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'file_id' })
    file: File;
}
