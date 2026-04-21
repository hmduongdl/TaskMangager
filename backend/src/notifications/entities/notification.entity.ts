import {
    Column,
    CreateDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { NotificationStatus, NotificationType } from '../enums/notification.enum';

@Entity({ name: 'notifications' })
export class Notification {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'user_id', type: 'uuid' })
    userId: string;

    @Column({ type: 'enum', enum: NotificationType })
    type: NotificationType;

    @Column({ type: 'varchar', length: 500 })
    title: string;

    @Column({ type: 'text' })
    message: string;

    @Column({ type: 'enum', enum: NotificationStatus, default: NotificationStatus.UNREAD })
    status: NotificationStatus;

    @Column({ type: 'json', nullable: true })
    data: any; // Dữ liệu metadata (task_id, file_id, etc.)

    @Column({ type: 'varchar', length: 500, nullable: true })
    actionUrl: string | null; // URL để redirect khi click

    @Column({ type: 'timestamptz', nullable: true })
    scheduledAt: Date | null; // Cho scheduled notifications

    @Column({ type: 'timestamptz', nullable: true })
    readAt: Date | null;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @ManyToOne(() => User, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user: User;
}

@Entity({ name: 'notification_settings' })
export class NotificationSetting {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'user_id', type: 'uuid' })
    userId: string;

    @Column({ type: 'enum', enum: NotificationType })
    type: NotificationType;

    @Column({ type: 'boolean', default: true })
    emailEnabled: boolean;

    @Column({ type: 'boolean', default: true })
    pushEnabled: boolean;

    @Column({ type: 'int', default: 0 })
    reminderMinutes: number; // Nhắc trước bao nhiêu phút

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @ManyToOne(() => User, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user: User;
}
