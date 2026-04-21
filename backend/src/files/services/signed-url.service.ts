import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as jwt from 'jsonwebtoken';
import { Repository } from 'typeorm';
import { User, UserRole } from '../../users/entities/user.entity';
import { File } from '../entities/file.entity';
import { AccessLevel } from '../enums/file.enum';

export interface SignedUrlPayload {
    fileId: string;
    userId?: string;
    expiresAt: number;
    accessType: 'download' | 'view';
}

@Injectable()
export class SignedUrlService {
    private readonly secretKey = process.env.FILE_SIGNING_SECRET || 'default-secret';

    constructor(
        @InjectRepository(File)
        private readonly fileRepository: Repository<File>,
    ) { }

    /**
     * Tạo signed URL cho file sharing
     */
    async generateSignedUrl(
        fileId: string,
        currentUser: User,
        options: {
            expiresIn?: number; // seconds, default 24h
            accessType?: 'download' | 'view';
            allowPublic?: boolean;
        } = {}
    ): Promise<{ signedUrl: string; expiresAt: Date }> {
        const { expiresIn = 86400, accessType = 'download', allowPublic = false } = options;

        const file = await this.fileRepository.findOne({
            where: { id: fileId },
            relations: ['owner'],
        });

        if (!file) {
            throw new NotFoundException('File not found');
        }

        // Kiểm tra quyền truy cập
        await this.validateAccess(file, currentUser, accessType);

        const expiresAt = new Date(Date.now() + expiresIn * 1000);

        const payload: SignedUrlPayload = {
            fileId,
            userId: allowPublic ? undefined : currentUser.id,
            expiresAt: Math.floor(expiresAt.getTime() / 1000),
            accessType,
        };

        const token = jwt.sign(payload, this.secretKey);
        const signedUrl = `${process.env.API_BASE_URL}/files/shared/${token}`;

        // Cập nhật thông tin chia sẻ cho file
        if (allowPublic) {
            file.expiresAt = expiresAt;
            await this.fileRepository.save(file);
        }

        return { signedUrl, expiresAt };
    }

    /**
     * Xác thực signed URL và trả về file
     */
    async validateSignedUrl(
        token: string,
        requestUserId?: string
    ): Promise<{ file: File; canAccess: boolean }> {
        try {
            const payload = jwt.verify(token, this.secretKey) as SignedUrlPayload;

            // Kiểm tra expiry
            if (payload.expiresAt < Math.floor(Date.now() / 1000)) {
                throw new ForbiddenException('Signed URL has expired');
            }

            const file = await this.fileRepository.findOne({
                where: { id: payload.fileId },
                relations: ['owner'],
            });

            if (!file) {
                throw new NotFoundException('File not found');
            }

            // Nếu URL yêu cầu user cụ thể
            if (payload.userId && payload.userId !== requestUserId) {
                throw new ForbiddenException('Access denied');
            }

            return { file, canAccess: true };

        } catch (error) {
            if (error instanceof jwt.JsonWebTokenError) {
                throw new ForbiddenException('Invalid signed URL');
            }
            throw error;
        }
    }

    /**
     * Tạo temporary upload URL (cho chunked upload)
     */
    async generateUploadUrl(
        fileName: string,
        userId: string,
        chunkIndex?: number
    ): Promise<{ uploadUrl: string; uploadToken: string }> {
        const payload = {
            fileName,
            userId,
            chunkIndex,
            type: 'upload',
            expiresAt: Math.floor(Date.now() / 1000) + 3600, // 1 hour
        };

        const token = jwt.sign(payload, this.secretKey);
        const uploadUrl = `${process.env.API_BASE_URL}/files/upload/${token}`;

        return { uploadUrl, uploadToken: token };
    }

    /**
     * Kiểm tra quyền truy cập file
     */
    private async validateAccess(
        file: File,
        user: User,
        accessType: 'download' | 'view'
    ): Promise<void> {
        // Owner luôn có quyền
        if (file.ownerId === user.id) {
            return;
        }

        // Admin có quyền với mọi file
        if (user.role === UserRole.SUPER_ADMIN) {
            return;
        }

        // Kiểm tra access level
        switch (file.accessLevel) {
            case AccessLevel.PRIVATE:
                throw new ForbiddenException('Access denied');

            case AccessLevel.DEPARTMENT:
                if (file.owner.department !== user.department) {
                    throw new ForbiddenException('Access denied - different department');
                }
                break;

            case AccessLevel.COMPANY:
                // Tất cả nhân viên trong công ty có thể truy cập
                if (user.role === UserRole.GUEST) {
                    throw new ForbiddenException('Access denied - guests cannot access company files');
                }
                break;

            case AccessLevel.PUBLIC:
                // Public files có thể được truy cập bởi mọi người
                break;
        }

        // Manager có thể truy cập file của staff trong phòng ban
        if (user.role === UserRole.MANAGER &&
            file.owner.department === user.department &&
            file.owner.role === UserRole.STAFF) {
            return;
        }
    }

    /**
     * Tạo batch signed URLs cho nhiều files
     */
    async generateBatchSignedUrls(
        fileIds: string[],
        currentUser: User,
        options: { expiresIn?: number; accessType?: 'download' | 'view' } = {}
    ): Promise<Array<{ fileId: string; signedUrl: string; error?: string }>> {
        const results = await Promise.allSettled(
            fileIds.map(async (fileId) => {
                const result = await this.generateSignedUrl(fileId, currentUser, options);
                return { fileId, signedUrl: result.signedUrl };
            })
        );

        return results.map((result, index) => {
            if (result.status === 'fulfilled') {
                return result.value;
            } else {
                return {
                    fileId: fileIds[index],
                    signedUrl: '',
                    error: result.reason.message,
                };
            }
        });
    }
}
