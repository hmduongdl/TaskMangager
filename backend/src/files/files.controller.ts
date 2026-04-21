import {
    BadRequestException,
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    Patch,
    Post,
    Query,
    Req,
    Res,
    UploadedFile,
    UseGuards,
    UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import { createReadStream, existsSync } from 'fs';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/types/auth-user.type';
import { FileType } from './enums/file.enum';
import { FilesService, QueryFilesDto } from './files.service';
import type { CreateFolderDto, UpdateFileDto } from './files.service';
import { ChunkedUploadService } from './services/chunked-upload.service';
import { SignedUrlService } from './services/signed-url.service';

@UseGuards(JwtAuthGuard)
@Controller('files')
export class FilesController {
    constructor(
        private readonly filesService: FilesService,
        private readonly chunkedUploadService: ChunkedUploadService,
        private readonly signedUrlService: SignedUrlService,
    ) { }

    // ───────────────── Files ─────────────────

    /** GET /files?folderId=&type=&page=&limit= */
    @Get()
    listFiles(
        @Query('folderId') folderId: string,
        @Query('type') type: FileType,
        @Query('page') page: string,
        @Query('limit') limit: string,
        @CurrentUser() user: AuthUser,
    ) {
        const query: QueryFilesDto = {
            folderId: folderId || undefined,
            type: type || undefined,
            page: page ? parseInt(page, 10) : undefined,
            limit: limit ? parseInt(limit, 10) : undefined,
        };
        return this.filesService.listFiles(query, user.sub);
    }

    /** GET /files/:id */
    @Get(':id')
    getFile(@Param('id') id: string, @CurrentUser() user: AuthUser) {
        return this.filesService.getFile(id, user.sub);
    }

    /** PATCH /files/:id */
    @Patch(':id')
    updateFile(
        @Param('id') id: string,
        @Body() dto: UpdateFileDto,
        @CurrentUser() user: AuthUser,
    ) {
        return this.filesService.updateFile(id, dto, user.sub);
    }

    /** DELETE /files/:id */
    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    deleteFile(@Param('id') id: string, @CurrentUser() user: AuthUser) {
        return this.filesService.deleteFile(id, user.sub);
    }

    /** GET /files/download/:id — tải file đã xác thực */
    @Get('download/:id')
    async downloadFile(
        @Param('id') id: string,
        @CurrentUser() user: AuthUser,
        @Res() res: Response,
    ) {
        const file = await this.filesService.getFile(id, user.sub);
        if (!existsSync(file.filePath)) {
            return res.status(404).json({ message: 'File vật lý không tồn tại' });
        }
        await this.filesService.incrementDownloadCount(id);
        res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.originalName)}"`);
        res.setHeader('Content-Type', file.mimeType);
        createReadStream(file.filePath).pipe(res);
    }

    // ───────────────── Folders ─────────────────

    /** GET /files/folders/tree — lấy toàn bộ cây folder */
    @Get('folders/tree')
    getFolderTree() {
        return this.filesService.getFolderTree();
    }

    /** GET /files/folders?parentId= */
    @Get('folders')
    listFolders(@Query('parentId') parentId: string) {
        return this.filesService.listFolders(parentId || undefined);
    }

    /** POST /files/folders */
    @Post('folders')
    createFolder(@Body() dto: CreateFolderDto, @CurrentUser() user: AuthUser) {
        if (!dto.name) throw new BadRequestException('Tên folder là bắt buộc');
        return this.filesService.createFolder(dto, user.sub);
    }

    /** DELETE /files/folders/:id */
    @Delete('folders/:id')
    @HttpCode(HttpStatus.NO_CONTENT)
    deleteFolder(@Param('id') id: string, @CurrentUser() user: AuthUser) {
        return this.filesService.deleteFolder(id, user.sub);
    }

    // ───────────────── Chunked Upload ─────────────────

    /** POST /files/upload/init — khởi tạo phiên upload */
    @Post('upload/init')
    initUpload(
        @Body()
        body: {
            originalName: string;
            totalSize: number;
            chunkCount: number;
            folderId?: string;
        },
        @CurrentUser() user: AuthUser,
    ) {
        const { originalName, totalSize, chunkCount, folderId } = body;
        if (!originalName || !totalSize || !chunkCount) {
            throw new BadRequestException('Thiếu thông tin upload');
        }
        return this.chunkedUploadService.initializeChunkedUpload(
            originalName,
            totalSize,
            chunkCount,
            user.sub,
            folderId,
        );
    }

    /** POST /files/upload/chunk — upload 1 chunk (multipart/form-data) */
    @Post('upload/chunk')
    @UseInterceptors(FileInterceptor('chunk'))
    async uploadChunk(
        @UploadedFile() file: Express.Multer.File,
        @Body('uploadSessionId') uploadSessionId: string,
        @Body('chunkIndex') chunkIndexStr: string,
        @CurrentUser() user: AuthUser,
    ) {
        if (!file) throw new BadRequestException('Không có dữ liệu chunk');
        const chunkIndex = parseInt(chunkIndexStr, 10);
        if (isNaN(chunkIndex)) throw new BadRequestException('chunkIndex không hợp lệ');
        return this.chunkedUploadService.uploadChunk(uploadSessionId, chunkIndex, file.buffer);
    }

    /** POST /files/upload/complete — hoàn tất upload và merge chunks */
    @Post('upload/complete')
    completeUpload(
        @Body('uploadSessionId') uploadSessionId: string,
        @CurrentUser() user: AuthUser,
    ) {
        if (!uploadSessionId) throw new BadRequestException('Thiếu uploadSessionId');
        return this.chunkedUploadService.mergeChunks(uploadSessionId);
    }

    /** POST /files/upload/cancel */
    @Post('upload/cancel')
    cancelUpload(
        @Body('uploadSessionId') uploadSessionId: string,
        @CurrentUser() user: AuthUser,
    ) {
        if (!uploadSessionId) throw new BadRequestException('Thiếu uploadSessionId');
        return this.chunkedUploadService.cancelUpload(uploadSessionId);
    }

    // ───────────────── Signed URL ─────────────────

    /** POST /files/:id/share — tạo signed URL chia sẻ */
    @Post(':id/share')
    async generateSignedUrl(
        @Param('id') id: string,
        @Body() body: { expiresIn?: number; accessType?: 'download' | 'view' },
        @CurrentUser() user: AuthUser,
        @Req() req: Request,
    ) {
        const file = await this.filesService.getFile(id, user.sub);
        // Dùng user entity tạm — signedUrlService cần User entity
        const result = await this.signedUrlService.generateSignedUrl(
            id,
            { id: user.sub, email: user.email, role: user.role } as any,
            { expiresIn: body.expiresIn ?? 86400, accessType: body.accessType ?? 'download' },
        );
        const baseUrl = `${req.protocol}://${req.get('host')}`;
        return {
            ...result,
            url: `${baseUrl}/api/files/shared/${(result as any).token ?? ''}`,
        };
    }
}
