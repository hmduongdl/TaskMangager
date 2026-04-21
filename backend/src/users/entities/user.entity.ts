import {
    Column,
    CreateDateColumn,
    Entity,
    OneToMany,
    PrimaryGeneratedColumn,
    Unique,
} from 'typeorm';
import { Project } from '../../projects/entities/project.entity';
import { Task } from '../../tasks/entities/task.entity';

export enum UserRole {
    SUPER_ADMIN = 'super_admin',
    MANAGER = 'manager',
    STAFF = 'staff',
    GUEST = 'guest',
    // Legacy aliases — kept for backward compat
    ADMIN = 'admin',
    MEMBER = 'member',
}

@Entity({ name: 'users' })
@Unique(['email'])
export class User {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 255 })
    email: string;

    @Column({ type: 'varchar', length: 255, select: false })
    password: string;

    @Column({ name: 'full_name', type: 'varchar', length: 255 })
    fullName: string;

    @Column({ type: 'text', nullable: true })
    avatar: string | null;

    @Column({ type: 'varchar', length: 30, default: UserRole.STAFF })
    role: UserRole;

    @Column({ type: 'varchar', length: 100, nullable: true })
    department: string | null;

    @Column({ type: 'varchar', length: 20, nullable: true })
    phone: string | null;

    @Column({ name: 'is_active', type: 'boolean', default: true })
    isActive: boolean;

    @Column({ name: 'last_login', type: 'timestamptz', nullable: true })
    lastLogin: Date | null;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @OneToMany(() => Task, (task) => task.assignee)
    assignedTasks: Task[];

    @OneToMany(() => Project, (project) => project.owner)
    ownedProjects: Project[];
}
