import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ContentsController } from './contents.controller';
import { ContentsService } from './contents.service';
import { Content, ContentCategory } from './entities/content.entity';

@Module({
    imports: [TypeOrmModule.forFeature([Content, ContentCategory])],
    controllers: [ContentsController],
    providers: [ContentsService],
    exports: [ContentsService],
})
export class ContentsModule { }
