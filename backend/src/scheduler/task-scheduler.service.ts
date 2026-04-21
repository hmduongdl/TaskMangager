import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { NotificationType } from '../notifications/enums/notification.enum';
import { NotificationsService } from '../notifications/notifications.service';
import { Task } from '../tasks/entities/task.entity';
import { TaskStatus } from '../tasks/enums/task-status.enum';

@Injectable()
export class TaskSchedulerService {
    constructor(
        @InjectRepository(Task)
        private readonly taskRepository: Repository<Task>,
        private readonly notificationsService: NotificationsService,
    ) { }

    /**
     * Chạy mỗi giờ để kiểm tra tasks sắp đến hạn
     */
    @Cron(CronExpression.EVERY_HOUR)
    async checkUpcomingDeadlines() {
        const now = new Date();
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

        // Tasks đến hạn trong 24h
        const urgentTasks = await this.taskRepository.find({
            where: {
                dueDate: LessThan(tomorrow),
                status: TaskStatus.TODO || TaskStatus.IN_PROGRESS,
            },
            relations: ['assignee', 'project'],
        });

        // Tasks đến hạn trong tuần
        const upcomingTasks = await this.taskRepository.find({
            where: {
                dueDate: LessThan(nextWeek),
                status: TaskStatus.TODO || TaskStatus.IN_PROGRESS,
            },
            relations: ['assignee', 'project'],
        });

        // Gửi thông báo cho tasks urgent
        for (const task of urgentTasks) {
            if (task.assigneeId) {
                await this.notificationsService.create({
                    userId: task.assigneeId,
                    type: NotificationType.TASK_DUE_SOON,
                    title: '⚠️ Task đến hạn trong 24h',
                    message: `Task "${task.title}" sẽ đến hạn vào ${task.dueDate?.toLocaleDateString('vi-VN')}`,
                    data: { taskId: task.id, projectId: task.projectId },
                    actionUrl: `/tasks/${task.id}`,
                });
            }
        }

        // Gửi thông báo weekly summary
        await this.sendWeeklySummary(upcomingTasks);
    }

    /**
     * Chạy mỗi ngày để kiểm tra tasks quá hạn
     */
    @Cron(CronExpression.EVERY_DAY_AT_9AM)
    async checkOverdueTasks() {
        const now = new Date();

        const overdueTasks = await this.taskRepository.find({
            where: {
                dueDate: LessThan(now),
                status: TaskStatus.TODO || TaskStatus.IN_PROGRESS,
            },
            relations: ['assignee', 'project'],
        });

        for (const task of overdueTasks) {
            if (task.assigneeId) {
                await this.notificationsService.create({
                    userId: task.assigneeId,
                    type: NotificationType.TASK_OVERDUE,
                    title: '🔴 Task quá hạn',
                    message: `Task "${task.title}" đã quá hạn từ ${task.dueDate?.toLocaleDateString('vi-VN')}`,
                    data: { taskId: task.id, projectId: task.projectId },
                    actionUrl: `/tasks/${task.id}`,
                });
            }
        }
    }

    /**
     * Gửi báo cáo tổng hợp hàng tuần
     */
    @Cron('0 8 * * 1')
    async sendWeeklyReport() {
        const startOfWeek = new Date();
        startOfWeek.setDate(startOfWeek.getDate() - 7);

        // Thống kê tasks hoàn thành trong tuần
        const completedTasks = await this.taskRepository.count({
            where: {
                status: TaskStatus.DONE,
                updatedAt: LessThan(startOfWeek),
            },
        });

        // Thống kê tasks đang pending
        const pendingTasks = await this.taskRepository.count({
            where: {
                status: TaskStatus.TODO || TaskStatus.IN_PROGRESS,
            },
        });

        // Gửi báo cáo cho managers
        const managers = await this.getManagerUsers();

        for (const manager of managers) {
            await this.notificationsService.create({
                userId: manager.id,
                type: NotificationType.SYSTEM_ANNOUNCEMENT,
                title: '📊 Báo cáo tuần',
                message: `Tuần vừa qua: ${completedTasks} tasks hoàn thành, ${pendingTasks} tasks đang xử lý`,
                data: {
                    completedTasks,
                    pendingTasks,
                    reportType: 'weekly'
                },
                actionUrl: '/dashboard/reports',
            });
        }
    }

    private async sendWeeklySummary(upcomingTasks: Task[]) {
        // Group tasks by assignee
        const tasksByAssignee = upcomingTasks.reduce((acc, task) => {
            if (task.assigneeId) {
                if (!acc[task.assigneeId]) {
                    acc[task.assigneeId] = [];
                }
                acc[task.assigneeId].push(task);
            }
            return acc;
        }, {} as Record<string, Task[]>);

        // Send summary to each assignee
        for (const [assigneeId, tasks] of Object.entries(tasksByAssignee)) {
            await this.notificationsService.create({
                userId: assigneeId,
                type: NotificationType.TASK_DUE_SOON,
                title: '📅 Tasks tuần tới',
                message: `Bạn có ${tasks.length} tasks cần hoàn thành trong tuần tới`,
                data: {
                    taskIds: tasks.map(t => t.id),
                    taskCount: tasks.length
                },
                actionUrl: '/calendar',
            });
        }
    }

    private async getManagerUsers(): Promise<{ id: string }[]> {
        // This should be implemented to get users with manager role
        // For now, returning empty array
        return [];
    }
}
