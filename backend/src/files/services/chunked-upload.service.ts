import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as crypto from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import { Repository } from 'typeorm';
import { File as FileEntity, FileChunk } from '../entities/file.entity';
import { FileStatus, FileType } from '../enums/file.enum';

@Injectable()
export class ChunkedUploadService {
    private readonly uploadDir = process.env.UPLOAD_DIR || 'uploads';
    private readonly chunkDir = path.join(this.uploadDir, 'chunks');

    constructor(
        @InjectRepository(FileEntity)
        private readonly fileRepository: Repository<FileEntity>,
        @InjectRepository(FileChunk)
        private readonly chunkRepository: Repository<FileChunk>,
    ) {
        this.ensureDirectoriesExist();
    }

    private async ensureDirectoriesExist() {
        await fs.mkdir(this.uploadDir, { recursive: true });
        await fs.mkdir(this.chunkDir, { recursive: true });
    }

    /**
     * Khởi tạo phiên upload chunked
     */
    async initializeChunkedUpload(
        originalName: string,
        totalSize: number,
        chunkCount: number,
        userId: string,
        folderId?: string,
    ): Promise<{ uploadSessionId: string; fileId: string }> {
        const uploadSessionId = crypto.randomUUID();
        const fileName = this.generateUniqueFileName(originalName);

        // Tạo file record
        const file = this.fileRepository.create({
            originalName,
            fileName,
            filePath: path.join(this.uploadDir, fileName),
            size: totalSize,
            status: FileStatus.UPLOADING,
            uploadSessionId,
            ownerId: userId,
            folderId,
            mimeType: this.getMimeType(originalName),
            type: this.getFileType(originalName) as unknown as FileType,
        });

        const savedFile = (await this.fileRepository.save(file)) as unknown as FileEntity;

        // Tạo chunk records
        const chunks = Array.from({ length: chunkCount }, (_, index) =>
            this.chunkRepository.create({
                fileId: savedFile.id,
                chunkIndex: index,
                chunkSize: 0, // Sẽ cập nhật khi upload
                chunkPath: path.join(this.chunkDir, `${uploadSessionId}_${index}`),
                isUploaded: false,
            })
        );

        await this.chunkRepository.save(chunks);

        return {
            uploadSessionId,
            fileId: savedFile.id,
        };
    }

    /**
     * Upload một chunk
     */
    async uploadChunk(
        uploadSessionId: string,
        chunkIndex: number,
        chunkBuffer: Buffer,
    ): Promise<{ success: boolean; uploadedChunks: number; totalChunks: number }> {
        const chunk = await this.chunkRepository.findOne({
            where: {
                file: { uploadSessionId },
                chunkIndex,
            },
            relations: ['file'],
        });

        if (!chunk) {
            throw new BadRequestException('Invalid chunk or upload session');
        }

        // Lưu chunk xuống đĩa
        await fs.writeFile(chunk.chunkPath, chunkBuffer);

        // Cập nhật chunk record
        chunk.chunkSize = chunkBuffer.length;
        chunk.isUploaded = true;
        await this.chunkRepository.save(chunk);

        // Kiểm tra xem tất cả chunks đã upload chưa
        const uploadedChunks = await this.chunkRepository.count({
            where: {
                file: { uploadSessionId },
                isUploaded: true,
            },
        });

        const totalChunks = await this.chunkRepository.count({
            where: { file: { uploadSessionId } },
        });

        // Nếu tất cả chunks đã upload, tiến hành merge
        if (uploadedChunks === totalChunks) {
            await this.mergeChunks(uploadSessionId);
        }

        return { success: true, uploadedChunks, totalChunks };
    }

    /**
     * Ghép các chunks thành file hoàn chỉnh
     */
    async mergeChunks(uploadSessionId: string): Promise<void> {
        const file = await this.fileRepository.findOne({
            where: { uploadSessionId },
        });

        const chunks = await this.chunkRepository.find({
            where: { file: { uploadSessionId } },
            order: { chunkIndex: 'ASC' },
        });

        // Tạo file output stream
        if (!file) throw new BadRequestException('File not found');
        const finalFilePath = file.filePath;
        const writeStream = await fs.open(finalFilePath, 'w');

        try {
            // Ghép các chunks theo thứ tự
            for (const chunk of chunks) {
                const chunkBuffer = await fs.readFile(chunk.chunkPath);
                await writeStream.write(chunkBuffer);

                // Xóa chunk file sau khi merge
                await fs.unlink(chunk.chunkPath);
            }

            // Cập nhật trạng thái file
            if (!file) throw new BadRequestException('File not found');
            file.status = FileStatus.READY;
            await this.fileRepository.save(file);

            // Xóa chunk records
            await this.chunkRepository.delete({ file: { uploadSessionId } });

        } finally {
            await writeStream.close();
        }
    }

    /**
     * Hủy upload session
     */
    async cancelUpload(uploadSessionId: string): Promise<void> {
        const chunks = await this.chunkRepository.find({
            where: { file: { uploadSessionId } },
        });

        // Xóa chunk files
        await Promise.all(
            chunks.map(async (chunk) => {
                try {
                    await fs.unlink(chunk.chunkPath);
                } catch {
                    // Ignore errors for non-existent files
                }
            })
        );

        // Xóa records
        await this.chunkRepository.delete({ file: { uploadSessionId } });
        await this.fileRepository.delete({ uploadSessionId });
    }

    private generateUniqueFileName(originalName: string): string {
        const ext = path.extname(originalName);
        const hash = crypto.randomBytes(16).toString('hex');
        return `${hash}${ext}`;
    }

    private getMimeType(fileName: string): string {
        const ext = path.extname(fileName).toLowerCase();
        const mimeTypes = {
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.webp': 'image/webp',
            '.pdf': 'application/pdf',
            '.doc': 'application/msword',
            '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            '.psd': 'image/vnd.adobe.photoshop',
            // Add more as needed
        };
        return mimeTypes[ext] || 'application/octet-stream';
    }

    private getFileType(fileName: string): string {
        const ext = path.extname(fileName).toLowerCase();

        if (['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(ext)) {
            return 'image';
        }
        if (['.psd', '.ai', '.sketch'].includes(ext)) {
            return 'design';
        }
        if (['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx'].includes(ext)) {
            return 'document';
        }
        if (['.mp4', '.avi', '.mov'].includes(ext)) {
            return 'video';
        }
        if (['.zip', '.rar', '.7z'].includes(ext)) {
            return 'archive';
        }

        return 'other';
    }
}
