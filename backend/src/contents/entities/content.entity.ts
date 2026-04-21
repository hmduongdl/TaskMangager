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
import { ContentStatus, ContentType } from '../enums/content.enum';

@Entity({ name: 'contents' })
export class Content {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 500 })
    title: string;

    @Column({ type: 'text' })
    content: string; // Markdown hoặc HTML

    @Column({ type: 'text', nullable: true })
    summary: string | null; // Tóm tắt

    @Column({ type: 'enum', enum: ContentType })
    type: ContentType;

    @Column({ type: 'enum', enum: ContentStatus, default: ContentStatus.DRAFT })
    status: ContentStatus;

    @Column({ name: 'category_id', type: 'uuid', nullable: true })
    categoryId: string | null;

    @Column({ name: 'author_id', type: 'uuid' })
    authorId: string;

    @Column({ type: 'simple-array', nullable: true })
    tags: string[]; // Từ khóa tìm kiếm

    @Column({ type: 'varchar', length: 500, unique: true })
    slug: string; // URL-friendly identifier

    @Column({ type: 'int', default: 0 })
    viewCount: number;

    @Column({ type: 'boolean', default: false })
    isPinned: boolean; // Ghim bài viết quan trọng

    @Column({ type: 'timestamptz', nullable: true })
    publishedAt: Date | null;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @ManyToOne(() => User, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'author_id' })
    author: User;

    @ManyToOne(() => ContentCategory, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'category_id' })
    category: ContentCategory | null;
}

@Entity({ name: 'content_categories' })
export class ContentCategory {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 255 })
    name: string;

    @Column({ type: 'text', nullable: true })
    description: string | null;

    @Column({ type: 'varchar', length: 255, unique: true })
    slug: string;

    @Column({ name: 'parent_id', type: 'uuid', nullable: true })
    parentId: string | null;

    @Column({ type: 'int', default: 0 })
    sortOrder: number;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @ManyToOne(() => ContentCategory, { nullable: true, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'parent_id' })
    parent: ContentCategory | null;

    @OneToMany(() => ContentCategory, (category) => category.parent)
    children: ContentCategory[];

    @OneToMany(() => Content, (content) => content.category)
    contents: Content[];
}
