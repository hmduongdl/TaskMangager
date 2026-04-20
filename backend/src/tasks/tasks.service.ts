import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateTaskDto } from './dto/create-task.dto';
import { QueryTaskDto } from './dto/query-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { Task } from './entities/task.entity';
import { TaskPriority } from './enums/task-priority.enum';
import { TaskStatus } from './enums/task-status.enum';

@Injectable()
export class TasksService {
    constructor(
        @InjectRepository(Task)
        private readonly tasksRepository: Repository<Task>,
    ) { }

    create(createTaskDto: CreateTaskDto) {
        const task = this.tasksRepository.create({
            title: createTaskDto.title,
            description: createTaskDto.description ?? null,
            status: createTaskDto.status ?? TaskStatus.TODO,
            priority: createTaskDto.priority ?? TaskPriority.MEDIUM,
            dueDate: createTaskDto.dueDate ? new Date(createTaskDto.dueDate) : null,
            projectId: createTaskDto.projectId,
            assigneeId: createTaskDto.assigneeId ?? null,
        });
        return this.tasksRepository.save(task);
    }

    findAll(query: QueryTaskDto) {
        const qb = this.tasksRepository
            .createQueryBuilder('task')
            .leftJoinAndSelect('task.project', 'project')
            .leftJoinAndSelect('task.assignee', 'assignee')
            .orderBy('task.dueDate', 'ASC', 'NULLS LAST');

        if (query.projectId) {
            qb.andWhere('task.projectId = :projectId', { projectId: query.projectId });
        }
        if (query.assigneeId) {
            qb.andWhere('task.assigneeId = :assigneeId', {
                assigneeId: query.assigneeId,
            });
        }
        if (query.status) {
            qb.andWhere('task.status = :status', { status: query.status });
        }
        if (query.priority) {
            qb.andWhere('task.priority = :priority', { priority: query.priority });
        }

        return qb.getMany();
    }

    async findById(id: string) {
        const task = await this.tasksRepository.findOne({
            where: { id },
            relations: {
                project: true,
                assignee: true,
            },
        });
        if (!task) {
            throw new NotFoundException('Task not found');
        }
        return task;
    }

    async update(id: string, updateTaskDto: UpdateTaskDto) {
        const task = await this.findById(id);
        if (updateTaskDto.title !== undefined) {
            task.title = updateTaskDto.title;
        }
        if (updateTaskDto.description !== undefined) {
            task.description = updateTaskDto.description;
        }
        if (updateTaskDto.status !== undefined) {
            task.status = updateTaskDto.status;
        }
        if (updateTaskDto.priority !== undefined) {
            task.priority = updateTaskDto.priority;
        }
        if (updateTaskDto.dueDate !== undefined) {
            task.dueDate = updateTaskDto.dueDate
                ? new Date(updateTaskDto.dueDate)
                : null;
        }
        if (updateTaskDto.assigneeId !== undefined) {
            task.assigneeId = updateTaskDto.assigneeId;
        }

        return this.tasksRepository.save(task);
    }
}
