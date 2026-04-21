import { Module } from '@nestjs/common';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { newDb } from 'pg-mem';
import { DataSource, DataSourceOptions } from 'typeorm';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';
import { Project } from '../src/projects/entities/project.entity';
import { ProjectsModule } from '../src/projects/projects.module';
import { Task } from '../src/tasks/entities/task.entity';
import { TasksModule } from '../src/tasks/tasks.module';
import { User } from '../src/users/entities/user.entity';
import { UsersModule } from '../src/users/users.module';

@Module({
    imports: [
        TypeOrmModule.forRootAsync({
            useFactory: (): TypeOrmModuleOptions => ({
                autoLoadEntities: true,
                type: 'postgres',
                entities: [User, Project, Task],
                synchronize: false,
            }),
            dataSourceFactory: async (options) => {
                const db = newDb({ autoCreateForeignKeyIndices: true });

                db.public.registerFunction({
                    name: 'current_database',
                    implementation: () => 'test',
                });

                db.public.registerFunction({
                    name: 'version',
                    implementation: () => 'PostgreSQL 14.0 (pg-mem)',
                });

                db.public.registerFunction({
                    name: 'uuid_generate_v4',
                    implementation: () => randomUUID(),
                });

                db.public.none(`
                    create table if not exists users (
                        id uuid primary key default uuid_generate_v4(),
                        email varchar(255) not null unique,
                        password varchar(255) not null,
                        full_name varchar(255) not null,
                        avatar text,
                        role text not null default 'member'
                    );

                    create table if not exists projects (
                        id uuid primary key default uuid_generate_v4(),
                        name varchar(255) not null,
                        owner_id uuid not null references users(id) on delete cascade
                    );

                    create table if not exists tasks (
                        id uuid primary key default uuid_generate_v4(),
                        title varchar(255) not null,
                        description text,
                        status text not null default 'todo',
                        priority text not null default 'medium',
                        due_date timestamptz,
                        project_id uuid not null references projects(id) on delete cascade,
                        assignee_id uuid references users(id) on delete set null
                    );
                `);

                const dataSource = await db.adapters.createTypeormDataSource(
                    options as DataSourceOptions,
                );
                await dataSource.initialize();
                return dataSource as DataSource;
            },
        }),
        UsersModule,
        ProjectsModule,
        TasksModule,
    ],
    providers: [JwtAuthGuard],
})
export class TestAppModule { }
