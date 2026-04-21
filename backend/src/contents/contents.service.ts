import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Content, ContentCategory } from './entities/content.entity';
import { ContentStatus, ContentType } from './enums/content.enum';

export interface CreateContentDto {
    title: string;
    content: string;
    summary?: string;
    type: ContentType;
    categoryId?: string;
    tags?: string[];
    slug?: string;
    isPinned?: boolean;
}

export interface UpdateContentDto {
    title?: string;
    content?: string;
    summary?: string;
    type?: ContentType;
    status?: ContentStatus;
    categoryId?: string;
    tags?: string[];
    isPinned?: boolean;
}

export interface QueryContentsDto {
    type?: ContentType;
    status?: ContentStatus;
    categoryId?: string;
    search?: string;
    isPinned?: boolean;
    page?: number;
    limit?: number;
}

@Injectable()
export class ContentsService {
    constructor(
        @InjectRepository(Content)
        private readonly contentRepo: Repository<Content>,
        @InjectRepository(ContentCategory)
        private readonly categoryRepo: Repository<ContentCategory>,
    ) { }

    async findAll(query: QueryContentsDto) {
        const qb = this.contentRepo
            .createQueryBuilder('c')
            .leftJoinAndSelect('c.author', 'author')
            .leftJoinAndSelect('c.category', 'category');

        if (query.type) {
            qb.andWhere('c.type = :type', { type: query.type });
        }
        if (query.status) {
            qb.andWhere('c.status = :status', { status: query.status });
        } else {
            // Mặc định chỉ trả về published nếu không có filter
            qb.andWhere('c.status = :status', { status: ContentStatus.PUBLISHED });
        }
        if (query.categoryId) {
            qb.andWhere('c.categoryId = :categoryId', { categoryId: query.categoryId });
        }
        if (query.search) {
            qb.andWhere('(c.title ILIKE :q OR c.content ILIKE :q)', { q: `%${query.search}%` });
        }
        if (query.isPinned !== undefined) {
            qb.andWhere('c.isPinned = :isPinned', { isPinned: query.isPinned });
        }

        qb.orderBy('c.isPinned', 'DESC').addOrderBy('c.createdAt', 'DESC');

        const page = query.page ?? 1;
        const limit = query.limit ?? 20;
        qb.skip((page - 1) * limit).take(limit);

        const [items, total] = await qb.getManyAndCount();
        return { items, total, page, limit };
    }

    async findOne(id: string): Promise<Content> {
        const item = await this.contentRepo.findOne({
            where: { id },
            relations: { author: true, category: true },
        });
        if (!item) throw new NotFoundException('Nội dung không tồn tại');
        await this.contentRepo.increment({ id }, 'viewCount', 1);
        return item;
    }

    async create(dto: CreateContentDto, authorId: string): Promise<Content> {
        const slug = dto.slug ?? this.generateSlug(dto.title);
        const item = this.contentRepo.create({
            title: dto.title,
            content: dto.content,
            summary: dto.summary ?? null,
            type: dto.type,
            status: ContentStatus.DRAFT,
            categoryId: dto.categoryId ?? null,
            authorId,
            tags: dto.tags ?? [],
            slug,
            isPinned: dto.isPinned ?? false,
        });
        return this.contentRepo.save(item);
    }

    async update(id: string, dto: UpdateContentDto): Promise<Content> {
        const item = await this.contentRepo.findOneOrFail({ where: { id } });
        Object.assign(item, dto);
        if (dto.status === ContentStatus.PUBLISHED && !item.publishedAt) {
            item.publishedAt = new Date();
        }
        return this.contentRepo.save(item);
    }

    async remove(id: string): Promise<void> {
        const item = await this.contentRepo.findOneOrFail({ where: { id } });
        await this.contentRepo.remove(item);
    }

    // ─── Categories ────────────────────────────────────────────────────────

    async findAllCategories(): Promise<ContentCategory[]> {
        return this.categoryRepo.find({ order: { name: 'ASC' } });
    }

    async createCategory(name: string, description?: string): Promise<ContentCategory> {
        const cat = this.categoryRepo.create({
            name,
            description: description ?? null,
            slug: this.generateSlug(name),
        });
        return this.categoryRepo.save(cat);
    }

    private generateSlug(title: string): string {
        const timestamp = Date.now();
        const base = title
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9\s-]/g, '')
            .replace(/\s+/g, '-')
            .slice(0, 80);
        return `${base}-${timestamp}`;
    }
}
