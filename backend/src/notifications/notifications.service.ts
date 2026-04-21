import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, MoreThan, Repository } from 'typeorm';
import { Notification, NotificationSetting } from './entities/notification.entity';
import { NotificationStatus, NotificationType } from './enums/notification.enum';

export interface CreateNotificationDto {
    userId: string;
    type: NotificationType;
    title: string;
    message: string;
    actionUrl?: string;
    data?: Record<string, unknown>;
    scheduledAt?: Date;
}

@Injectable()
export class NotificationsService {
    constructor(
        @InjectRepository(Notification)
        private readonly notifRepo: Repository<Notification>,
        @InjectRepository(NotificationSetting)
        private readonly settingRepo: Repository<NotificationSetting>,
    ) {}

    /** Tạo một notification mới cho user */
    async create(dto: CreateNotificationDto): Promise<Notification> {
        const notif = this.notifRepo.create({
            userId: dto.userId,
            type: dto.type,
            title: dto.title,
            message: dto.message,
            actionUrl: dto.actionUrl ?? null,
            data: dto.data ?? null,
            scheduledAt: dto.scheduledAt ?? null,
            status: NotificationStatus.UNREAD,
        });
        return this.notifRepo.save(notif);
    }

    /** Lấy tất cả notification của user (chưa đọc trước) */
    async findByUser(userId: string): Promise<Notification[]> {
        return this.notifRepo.find({
            where: { userId },
            order: { createdAt: 'DESC' },
            take: 50,
        });
    }

    /** Đếm số notification chưa đọc */
    async countUnread(userId: string): Promise<number> {
        return this.notifRepo.count({
            where: { userId, status: NotificationStatus.UNREAD },
        });
    }

    /** Đánh dấu một notification là đã đọc */
    async markRead(id: string, userId: string): Promise<Notification> {
        await this.notifRepo.update(
            { id, userId },
            { status: NotificationStatus.READ, readAt: new Date() },
        );
        return this.notifRepo.findOneOrFail({ where: { id } });
    }

    /** Đánh dấu tất cả notification của user là đã đọc */
    async markAllRead(userId: string): Promise<{ affected: number }> {
        const result = await this.notifRepo.update(
            { userId, status: NotificationStatus.UNREAD },
            { status: NotificationStatus.READ, readAt: new Date() },
        );
        return { affected: result.affected ?? 0 };
    }

    /** Xóa các notification cũ hơn 30 ngày (gọi bởi Cron) */
    async cleanupOld(): Promise<void> {
        const cutoff = new Date(Date.now() - 30 * 24 * 3600 * 1000);
        await this.notifRepo.delete({ createdAt: LessThan(cutoff) });
    }

    /**
     * Kiểm tra xem đã có notification loại này gửi cho user trong khoảng thời gian gần đây chưa.
     * Dùng để tránh gửi trùng lặp khi Cron chạy.
     */
    async alreadyNotifiedRecently(
        userId: string,
        type: NotificationType,
        withinMs: number,
    ): Promise<boolean> {
        const since = new Date(Date.now() - withinMs);
        const count = await this.notifRepo.count({
            where: { userId, type, createdAt: MoreThan(since) },
        });
        return count > 0;
    }
}
