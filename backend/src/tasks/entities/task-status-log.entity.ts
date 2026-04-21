import {
    Column,
    CreateDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Task } from './task.entity';

/**
 * Ghi lại lịch sử mỗi lần trạng thái của Task thay đổi.
 * Dùng để audit trail và phân tích workflow.
 */
@Entity({ name: 'task_status_logs' })
export class TaskStatusLog {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'task_id', type: 'uuid' })
    taskId: string;

    @Column({ name: 'from_status', type: 'varchar', length: 30, nullable: true })
    fromStatus: string | null;

    @Column({ name: 'to_status', type: 'varchar', length: 30 })
    toStatus: string;

    @Column({ name: 'changed_by_id', type: 'uuid', nullable: true })
    changedById: string | null;

    @Column({ type: 'text', nullable: true })
    note: string | null;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @ManyToOne(() => Task, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'task_id' })
    task: Task;

    @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'changed_by_id' })
    changedBy: User | null;
}
