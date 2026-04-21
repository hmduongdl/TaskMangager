import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notification, NotificationSetting } from './entities/notification.entity';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

@Module({
    imports: [TypeOrmModule.forFeature([Notification, NotificationSetting])],
    controllers: [NotificationsController],
    providers: [NotificationsService],
    exports: [NotificationsService], // Export để TasksModule dùng được
})
export class NotificationsModule {}
