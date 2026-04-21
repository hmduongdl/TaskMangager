import { Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/types/auth-user.type';
import { NotificationsService } from './notifications.service';

@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
    constructor(private readonly notificationsService: NotificationsService) {}

    /** GET /notifications — danh sách notification của user hiện tại */
    @Get()
    findAll(@CurrentUser() user: AuthUser) {
        return this.notificationsService.findByUser(user.sub);
    }

    /** GET /notifications/unread-count — số lượng chưa đọc */
    @Get('unread-count')
    unreadCount(@CurrentUser() user: AuthUser) {
        return this.notificationsService.countUnread(user.sub);
    }

    /** PATCH /notifications/:id/read — đánh dấu 1 cái đã đọc */
    @Patch(':id/read')
    markRead(@Param('id') id: string, @CurrentUser() user: AuthUser) {
        return this.notificationsService.markRead(id, user.sub);
    }

    /** PATCH /notifications/read-all — đánh dấu tất cả đã đọc */
    @Patch('read-all')
    markAllRead(@CurrentUser() user: AuthUser) {
        return this.notificationsService.markAllRead(user.sub);
    }
}
