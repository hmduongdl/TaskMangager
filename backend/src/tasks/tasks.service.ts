import {
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { AuthUser } from '../common/types/auth-user.type';
import { NotificationType } from '../notifications/enums/notification.enum';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { QueryTaskDto } from './dto/query-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TaskStatusLog } from './entities/task-status-log.entity';
import { Task } from './entities/task.entity';
import { TaskPriority } from './enums/task-priority.enum';
import { validateTransition } from './enums/task-state-machine';
import { TaskStatus } from './enums/task-status.enum';

@Injectable()
export class TasksService {
    constructor(
        @InjectRepository(Task)
        private readonly tasksRepository: Repository<Task>,
        @InjectRepository(TaskStatusLog)
        private readonly statusLogRepository: Repository<TaskStatusLog>,
        private readonly notificationsService: NotificationsService,
    ) { }

    async create(createTaskDto: CreateTaskDto, user: AuthUser) {
        const task = this.tasksRepository.create({
            title: createTaskDto.title,
            description: createTaskDto.description ?? null,
            status: TaskStatus.TODO,
            priority: createTaskDto.priority ?? TaskPriority.MEDIUM,
            dueDate: createTaskDto.dueDate ? new Date(createTaskDto.dueDate) : null,
            projectId: createTaskDto.projectId,
            creatorId: user.sub,
            assigneeId: createTaskDto.assigneeId ?? null,
            tags: createTaskDto.tags ?? null,
        });
        const saved = await this.tasksRepository.save(task);

        // Ghi log khởi tạo
        await this.statusLogRepository.save(
            this.statusLogRepository.create({
                taskId: saved.id,
                fromStatus: null,
                toStatus: TaskStatus.TODO,
                changedById: user.sub,
                note: 'Task được tạo mới',
            }),
        );

        // Gửi notification cho assignee (nếu có)
        if (saved.assigneeId && saved.assigneeId !== user.sub) {
            await this.notificationsService.create({
                userId: saved.assigneeId,
                type: NotificationType.TASK_ASSIGNED,
                title: `📋 Bạn có task mới: ${saved.title}`,
                message: `Task "${saved.title}" vừa được giao cho bạn.`,
                actionUrl: `/tasks/${saved.id}`,
                data: { taskId: saved.id },
            });
        }

        return saved;
    }

    findAll(query: QueryTaskDto) {
        const qb = this.tasksRepository
            .createQueryBuilder('task')
            .leftJoinAndSelect('task.project', 'project')
            .leftJoinAndSelect('task.assignee', 'assignee')
            .leftJoinAndSelect('task.creator', 'creator')
            .orderBy('task.dueDate', 'ASC', 'NULLS LAST');

        if (query.projectId) {
            qb.andWhere('task.projectId = :projectId', { projectId: query.projectId });
        }
        if (query.assigneeId) {
            qb.andWhere('task.assigneeId = :assigneeId', { assigneeId: query.assigneeId });
        }
        if (query.status) {
            qb.andWhere('task.status = :status', { status: query.status });
        }
        if (query.priority) {
            qb.andWhere('task.priority = :priority', { priority: query.priority });
        }
        if (query.startDate && query.endDate) {
            qb.andWhere('task.dueDate BETWEEN :start AND :end', {
                start: new Date(query.startDate),
                end: new Date(query.endDate),
            });
        } else if (query.startDate) {
            qb.andWhere('task.dueDate >= :start', { start: new Date(query.startDate) });
        } else if (query.endDate) {
            qb.andWhere('task.dueDate <= :end', { end: new Date(query.endDate) });
        }

        if (query.sortBy) {
            const sortColumnByKey: Record<NonNullable<QueryTaskDto['sortBy']>, string> = {
                dueDate: 'task.dueDate',
                title: 'task.title',
                status: 'task.status',
                priority: 'task.priority',
            };
            const sortColumn = sortColumnByKey[query.sortBy];
            const sortOrder = query.sortOrder ?? 'ASC';
            qb.orderBy(sortColumn, sortOrder, query.sortBy === 'dueDate' ? 'NULLS LAST' : undefined);
        }

        const shouldPaginate = query.page !== undefined || query.limit !== undefined;
        if (!shouldPaginate) {
            return qb.getMany();
        }

        const page = query.page ?? 1;
        const limit = query.limit ?? 20;
        qb.skip((page - 1) * limit).take(limit);
        return qb.getManyAndCount().then(([items, total]) => ({ items, total, page, limit }));
    }

    async findById(id: string) {
        const task = await this.tasksRepository.findOne({
            where: { id },
            relations: { project: true, assignee: true, creator: true },
        });
        if (!task) throw new NotFoundException('Task không tồn tại');
        return task;
    }

    /** Lấy lịch sử trạng thái của task */
    async findStatusLogs(taskId: string) {
        return this.statusLogRepository.find({
            where: { taskId },
            relations: { changedBy: true },
            order: { createdAt: 'DESC' },
        });
    }

    /**
     * Cập nhật trạng thái task qua State Machine.
     * Chỉ các transition hợp lệ mới được chấp nhận.
     */
    async updateStatus(
        taskId: string,
        newStatus: TaskStatus,
        user: AuthUser,
        note?: string,
    ) {
        const task = await this.findById(taskId);
        const isAssignee = task.assigneeId === user.sub;

        // Validate transition (throws nếu không hợp lệ)
        validateTransition(task.status, newStatus, user.role, isAssignee);

        const oldStatus = task.status;
        task.status = newStatus;

        // Cập nhật timestamps tự động
        if (newStatus === TaskStatus.IN_PROGRESS && !task.startedAt) {
            task.startedAt = new Date();
        }
        if (newStatus === TaskStatus.DONE) {
            task.completedAt = new Date();
        }
        if (newStatus === TaskStatus.CANCELLED || newStatus === TaskStatus.TODO) {
            task.completedAt = null;
        }

        const saved = await this.tasksRepository.save(task);

        // Ghi audit log
        await this.statusLogRepository.save(
            this.statusLogRepository.create({
                taskId: task.id,
                fromStatus: oldStatus,
                toStatus: newStatus,
                changedById: user.sub,
                note: note ?? null,
            }),
        );

        // Gửi notification cho assignee khi status thay đổi
        const notifyUserId =
            task.assigneeId && task.assigneeId !== user.sub
                ? task.assigneeId
                : task.creatorId && task.creatorId !== user.sub
                    ? task.creatorId
                    : null;

        if (notifyUserId) {
            await this.notificationsService.create({
                userId: notifyUserId,
                type: NotificationType.TASK_ASSIGNED,
                title: `🔄 Task "${task.title}" đã chuyển sang ${newStatus}`,
                message: `Trạng thái task được cập nhật từ "${oldStatus}" → "${newStatus}"`,
                actionUrl: `/tasks/${task.id}`,
                data: { taskId: task.id, oldStatus, newStatus },
            });
        }

        return saved;
    }

    async update(id: string, updateTaskDto: UpdateTaskDto, user: AuthUser) {
        const task = await this.findById(id);

        const isManagerOrAbove =
            user.role === 'super_admin' ||
            user.role === 'admin' ||
            user.role === 'manager';

        if (!isManagerOrAbove && task.project.ownerId !== user.sub && task.assigneeId !== user.sub) {
            throw new ForbiddenException('Bạn không có quyền chỉnh sửa task này');
        }

        const previousAssigneeId = task.assigneeId;

        if (updateTaskDto.title !== undefined) task.title = updateTaskDto.title;
        if (updateTaskDto.description !== undefined) task.description = updateTaskDto.description;
        if (updateTaskDto.priority !== undefined) task.priority = updateTaskDto.priority;
        if (updateTaskDto.dueDate !== undefined) {
            task.dueDate = updateTaskDto.dueDate ? new Date(updateTaskDto.dueDate) : null;
        }
        if (updateTaskDto.assigneeId !== undefined) task.assigneeId = updateTaskDto.assigneeId;
        if (updateTaskDto.tags !== undefined) task.tags = updateTaskDto.tags ?? null;

        const saved = await this.tasksRepository.save(task);

        // Gửi notification khi thay đổi assignee
        if (
            updateTaskDto.assigneeId !== undefined &&
            updateTaskDto.assigneeId !== previousAssigneeId &&
            updateTaskDto.assigneeId &&
            updateTaskDto.assigneeId !== user.sub
        ) {
            await this.notificationsService.create({
                userId: updateTaskDto.assigneeId,
                type: NotificationType.TASK_ASSIGNED,
                title: `📋 Bạn được giao task: ${task.title}`,
                message: `Task "${task.title}" vừa được assign cho bạn.`,
                actionUrl: `/tasks/${task.id}`,
                data: { taskId: task.id },
            });
        }

        return saved;
    }

    async remove(id: string, user: AuthUser) {
        const task = await this.findById(id);

        const isManagerOrAbove =
            user.role === 'super_admin' ||
            user.role === 'admin' ||
            user.role === 'manager';

        if (!isManagerOrAbove && task.project.ownerId !== user.sub) {
            throw new ForbiddenException('Bạn không có quyền xóa task này');
        }

        await this.tasksRepository.remove(task);
        return { message: 'Xóa task thành công' };
    }

    /** Query tasks trong khoảng thời gian — dùng cho Calendar */
    async findByDateRange(start: Date, end: Date) {
        return this.tasksRepository.find({
            where: { dueDate: Between(start, end) },
            relations: { assignee: true, project: true },
            order: { dueDate: 'ASC' },
        });
    }
}


