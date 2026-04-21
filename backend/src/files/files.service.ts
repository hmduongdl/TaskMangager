import {
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as fs from 'fs/promises';
import { IsNull, Repository } from 'typeorm';
import { File as FileEntity, Folder } from './entities/file.entity';
import { AccessLevel, FileType } from './enums/file.enum';

export interface QueryFilesDto {
    folderId?: string;
    type?: FileType;
    page?: number;
    limit?: number;
}

export interface CreateFolderDto {
    name: string;
    parentId?: string;
    description?: string;
    accessLevel?: AccessLevel;
}

export interface UpdateFileDto {
    description?: string;
    accessLevel?: AccessLevel;
}

@Injectable()
export class FilesService {
    constructor(
        @InjectRepository(FileEntity)
        private readonly fileRepo: Repository<FileEntity>,
        @InjectRepository(Folder)
        private readonly folderRepo: Repository<Folder>,
    ) { }

    /** Lấy danh sách file trong folder */
    async listFiles(query: QueryFilesDto, userId: string) {
        const qb = this.fileRepo
            .createQueryBuilder('file')
            .leftJoinAndSelect('file.owner', 'owner');

        if (query.folderId) {
            qb.where('file.folderId = :folderId', { folderId: query.folderId });
        } else {
            qb.where('file.folderId IS NULL');
        }

        if (query.type) {
            qb.andWhere('file.type = :type', { type: query.type });
        }

        qb.orderBy('file.createdAt', 'DESC');

        const page = query.page ?? 1;
        const limit = query.limit ?? 50;
        qb.skip((page - 1) * limit).take(limit);

        const [items, total] = await qb.getManyAndCount();
        return { items, total, page, limit };
    }

    /** Lấy danh sách folder con */
    async listFolders(parentId?: string) {
        const where = parentId
            ? { parentId }
            : { parentId: IsNull() };
        return this.folderRepo.find({ where, order: { name: 'ASC' } });
    }

    /** Lấy toàn bộ cây folder */
    async getFolderTree() {
        const allFolders = await this.folderRepo.find({ order: { name: 'ASC' } });
        return this.buildTree(allFolders, null);
    }

    private buildTree(folders: Folder[], parentId: string | null): any[] {
        return folders
            .filter((f) => f.parentId === parentId)
            .map((f) => ({
                ...f,
                children: this.buildTree(folders, f.id),
            }));
    }

    /** Tạo folder mới */
    async createFolder(dto: CreateFolderDto, userId: string): Promise<Folder> {
        if (dto.parentId) {
            const parent = await this.folderRepo.findOne({ where: { id: dto.parentId } });
            if (!parent) throw new NotFoundException('Folder cha không tồn tại');
        }
        const folder = this.folderRepo.create({
            name: dto.name,
            description: dto.description ?? null,
            parentId: dto.parentId ?? null,
            ownerId: userId,
            accessLevel: dto.accessLevel ?? AccessLevel.PRIVATE,
        });
        return this.folderRepo.save(folder);
    }

    /** Lấy thông tin 1 file */
    async getFile(id: string, userId: string): Promise<FileEntity> {
        const file = await this.fileRepo.findOne({
            where: { id },
            relations: { owner: true, folder: true },
        });
        if (!file) throw new NotFoundException('File không tồn tại');
        return file;
    }

    /** Cập nhật metadata file */
    async updateFile(id: string, dto: UpdateFileDto, userId: string): Promise<FileEntity> {
        const file = await this.getFile(id, userId);
        if (file.ownerId !== userId) {
            throw new ForbiddenException('Bạn không có quyền sửa file này');
        }
        Object.assign(file, dto);
        return this.fileRepo.save(file);
    }

    /** Xóa file khỏi DB + disk */
    async deleteFile(id: string, userId: string): Promise<void> {
        const file = await this.getFile(id, userId);
        if (file.ownerId !== userId) {
            throw new ForbiddenException('Bạn không có quyền xóa file này');
        }
        // Xóa file vật lý
        try {
            await fs.unlink(file.filePath);
        } catch {
            // Bỏ qua lỗi nếu file vật lý không tồn tại
        }
        await this.fileRepo.delete(id);
    }

    /** Xóa folder */
    async deleteFolder(id: string, userId: string): Promise<void> {
        const folder = await this.folderRepo.findOne({ where: { id } });
        if (!folder) throw new NotFoundException('Folder không tồn tại');
        if (folder.ownerId !== userId) {
            throw new ForbiddenException('Bạn không có quyền xóa folder này');
        }
        await this.folderRepo.delete(id);
    }

    /** Tăng download count */
    async incrementDownloadCount(id: string): Promise<void> {
        await this.fileRepo.increment({ id }, 'downloadCount', 1);
    }
}
