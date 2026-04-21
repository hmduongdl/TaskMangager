import {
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
    UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/types/auth-user.type';
import { ContentsService, QueryContentsDto } from './contents.service';
import type { CreateContentDto, UpdateContentDto } from './contents.service';
import { ContentStatus, ContentType } from './enums/content.enum';

@UseGuards(JwtAuthGuard)
@Controller('contents')
export class ContentsController {
    constructor(private readonly contentsService: ContentsService) { }

    /** GET /contents — Danh sách nội dung */
    @Get()
    findAll(
        @Query('type') type: ContentType,
        @Query('status') status: ContentStatus,
        @Query('categoryId') categoryId: string,
        @Query('search') search: string,
        @Query('isPinned') isPinned: string,
        @Query('page') page: string,
        @Query('limit') limit: string,
    ) {
        const query: QueryContentsDto = {
            type: type || undefined,
            status: status || undefined,
            categoryId: categoryId || undefined,
            search: search || undefined,
            isPinned: isPinned !== undefined ? isPinned === 'true' : undefined,
            page: page ? parseInt(page, 10) : undefined,
            limit: limit ? parseInt(limit, 10) : undefined,
        };
        return this.contentsService.findAll(query);
    }

    /** GET /contents/categories — Danh sách category */
    @Get('categories')
    findAllCategories() {
        return this.contentsService.findAllCategories();
    }

    /** GET /contents/:id */
    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.contentsService.findOne(id);
    }

    /** POST /contents */
    @Post()
    create(@Body() dto: CreateContentDto, @CurrentUser() user: AuthUser) {
        return this.contentsService.create(dto, user.sub);
    }

    /** POST /contents/categories */
    @Post('categories')
    createCategory(@Body() body: { name: string; description?: string }) {
        return this.contentsService.createCategory(body.name, body.description);
    }

    /** PATCH /contents/:id */
    @Patch(':id')
    update(@Param('id') id: string, @Body() dto: UpdateContentDto) {
        return this.contentsService.update(id, dto);
    }

    /** DELETE /contents/:id */
    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    remove(@Param('id') id: string) {
        return this.contentsService.remove(id);
    }
}
