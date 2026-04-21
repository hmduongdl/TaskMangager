import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { File, FileChunk, Folder } from './entities/file.entity';
import { FilesController } from './files.controller';
import { FilesService } from './files.service';
import { ChunkedUploadService } from './services/chunked-upload.service';
import { SignedUrlService } from './services/signed-url.service';

@Module({
    imports: [TypeOrmModule.forFeature([File, Folder, FileChunk])],
    controllers: [FilesController],
    providers: [FilesService, ChunkedUploadService, SignedUrlService],
    exports: [FilesService, ChunkedUploadService, SignedUrlService],
})
export class FilesModule { }
