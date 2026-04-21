import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    Query,
    UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import type { AuthUser } from '../common/types/auth-user.type';
import { CreateTaskDto } from './dto/create-task.dto';
import { QueryTaskDto } from './dto/query-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TaskStatus } from './enums/task-status.enum';
import { TasksService } from './tasks.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('tasks')
export class TasksController {
    constructor(private readonly tasksService: TasksService) {}

    /** POST /tasks — [MANAGER+] tạo task mới */
    @Post()
    @Roles('manager')
    create(@Body() createTaskDto: CreateTaskDto, @CurrentUser() user: AuthUser) {
        return this.tasksService.create(createTaskDto, user);
    }

    /** GET /tasks — danh sách task (filter, sort, pagination) */
    @Get()
    findAll(@Query() query: QueryTaskDto) {
        return this.tasksService.findAll(query);
    }

    /** GET /tasks/:id — chi tiết task */
    @Get(':id')
    findById(@Param('id') id: string) {
        return this.tasksService.findById(id);
    }

    /** GET /tasks/:id/logs — lịch sử thay đổi trạng thái */
    @Get(':id/logs')
    getStatusLogs(@Param('id') id: string) {
        return this.tasksService.findStatusLogs(id);
    }

    /**
     * PATCH /tasks/:id/status — chuyển trạng thái qua State Machine
     * Body: { status: TaskStatus, note?: string }
     */
    @Patch(':id/status')
    updateStatus(
        @Param('id') id: string,
        @Body() body: { status: TaskStatus; note?: string },
        @CurrentUser() user: AuthUser,
    ) {
        return this.tasksService.updateStatus(id, body.status, user, body.note);
    }

    /** PATCH /tasks/:id — cập nhật thông tin task (không phải status) */
    @Patch(':id')
    @Roles('manager')
    update(
        @Param('id') id: string,
        @Body() updateTaskDto: UpdateTaskDto,
        @CurrentUser() user: AuthUser,
    ) {
        return this.tasksService.update(id, updateTaskDto, user);
    }

    /** DELETE /tasks/:id — [MANAGER+] xóa task */
    @Delete(':id')
    @Roles('manager')
    remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
        return this.tasksService.remove(id, user);
    }
}

