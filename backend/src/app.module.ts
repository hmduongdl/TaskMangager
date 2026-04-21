import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { ContentsModule } from './contents/contents.module';
import { Content, ContentCategory } from './contents/entities/content.entity';
import { File, FileChunk, Folder } from './files/entities/file.entity';
import { FilesModule } from './files/files.module';
import { Notification, NotificationSetting } from './notifications/entities/notification.entity';
import { NotificationsModule } from './notifications/notifications.module';
import { Project } from './projects/entities/project.entity';
import { ProjectsModule } from './projects/projects.module';
import { Task } from './tasks/entities/task.entity';
import { TaskStatusLog } from './tasks/entities/task-status-log.entity';
import { TasksModule } from './tasks/tasks.module';
import { User } from './users/entities/user.entity';
import { UsersModule } from './users/users.module';

@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        ScheduleModule.forRoot(),
        TypeOrmModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (configService: ConfigService) => ({
                type: 'postgres',
                host: configService.get<string>('DB_HOST', 'localhost'),
                port: configService.get<number>('DB_PORT', 5432),
                username: configService.get<string>('DB_USER', 'postgres'),
                password: configService.get<string>('DB_PASSWORD', 'postgres'),
                database: configService.get<string>('DB_NAME', 'task_manager'),
                entities: [
                    User,
                    Project,
                    Task,
                    TaskStatusLog,
                    File,
                    Folder,
                    FileChunk,
                    Content,
                    ContentCategory,
                    Notification,
                    NotificationSetting,
                ],
                synchronize: configService.get<string>('DB_SYNCHRONIZE', 'true') === 'true',
            }),
        }),
        UsersModule,
        AuthModule,
        ProjectsModule,
        TasksModule,
        FilesModule,
        ContentsModule,
        NotificationsModule,
    ],
})
export class AppModule { }
