import { ForbiddenException, Injectable } from '@nestjs/common';
import { AuthUser } from '../../common/types/auth-user.type';
import { UserRole } from '../../users/entities/user.entity';
import { TaskStatus } from '../enums/task-status.enum';

export interface StateTransition {
    from: TaskStatus;
    to: TaskStatus;
    allowedRoles: UserRole[];
    requiresOwnership?: boolean;
    requiresSameAssignee?: boolean;
}

@Injectable()
export class TaskStateMachineService {
    private readonly transitions: StateTransition[] = [
        // TODO -> IN_PROGRESS: Assignee hoặc Manager có thể bắt đầu
        {
            from: TaskStatus.TODO,
            to: TaskStatus.IN_PROGRESS,
            allowedRoles: [UserRole.STAFF, UserRole.MANAGER, UserRole.SUPER_ADMIN],
            requiresSameAssignee: true,
        },

        // IN_PROGRESS -> REVIEW: Assignee hoặc Manager có thể gửi review
        {
            from: TaskStatus.IN_PROGRESS,
            to: TaskStatus.REVIEW,
            allowedRoles: [UserRole.STAFF, UserRole.MANAGER, UserRole.SUPER_ADMIN],
            requiresSameAssignee: true,
        },

        // IN_PROGRESS -> TODO: Có thể quay lại TODO nếu cần
        {
            from: TaskStatus.IN_PROGRESS,
            to: TaskStatus.TODO,
            allowedRoles: [UserRole.STAFF, UserRole.MANAGER, UserRole.SUPER_ADMIN],
            requiresSameAssignee: true,
        },

        // REVIEW -> DONE: Chỉ Manager+ mới có thể approve
        {
            from: TaskStatus.REVIEW,
            to: TaskStatus.DONE,
            allowedRoles: [UserRole.MANAGER, UserRole.SUPER_ADMIN],
        },

        // REVIEW -> IN_PROGRESS: Manager có thể yêu cầu chỉnh sửa
        {
            from: TaskStatus.REVIEW,
            to: TaskStatus.IN_PROGRESS,
            allowedRoles: [UserRole.MANAGER, UserRole.SUPER_ADMIN],
        },

        // Bất kỳ trạng thái nào -> CANCELLED: Manager+ có thể hủy
        {
            from: TaskStatus.TODO,
            to: TaskStatus.CANCELLED,
            allowedRoles: [UserRole.MANAGER, UserRole.SUPER_ADMIN],
        },
        {
            from: TaskStatus.IN_PROGRESS,
            to: TaskStatus.CANCELLED,
            allowedRoles: [UserRole.MANAGER, UserRole.SUPER_ADMIN],
        },
        {
            from: TaskStatus.REVIEW,
            to: TaskStatus.CANCELLED,
            allowedRoles: [UserRole.MANAGER, UserRole.SUPER_ADMIN],
        },

        // DONE -> REVIEW: Có thể reopen nếu cần (chỉ Manager+)
        {
            from: TaskStatus.DONE,
            to: TaskStatus.REVIEW,
            allowedRoles: [UserRole.MANAGER, UserRole.SUPER_ADMIN],
        },

        // CANCELLED -> TODO: Có thể reactive task (chỉ Manager+)
        {
            from: TaskStatus.CANCELLED,
            to: TaskStatus.TODO,
            allowedRoles: [UserRole.MANAGER, UserRole.SUPER_ADMIN],
        },
    ];

    /**
     * Kiểm tra xem user có thể chuyển task từ trạng thái A sang B không
     */
    canTransition(
        fromStatus: TaskStatus,
        toStatus: TaskStatus,
        currentUser: AuthUser,
        taskAssigneeId?: string,
    ): boolean {
        // Nếu không thay đổi trạng thái thì luôn cho phép
        if (fromStatus === toStatus) {
            return true;
        }

        const transition = this.transitions.find(
            (t) => t.from === fromStatus && t.to === toStatus
        );

        if (!transition) {
            return false;
        }

        // Kiểm tra role
        if (!transition.allowedRoles.includes(currentUser.role)) {
            return false;
        }

        // Kiểm tra xem có phải assignee không (nếu yêu cầu)
        if (transition.requiresSameAssignee) {
            if (!taskAssigneeId || taskAssigneeId !== currentUser.id) {
                // Manager+ có thể override rule này
                if (![UserRole.MANAGER, UserRole.SUPER_ADMIN].includes(currentUser.role)) {
                    return false;
                }
            }
        }

        return true;
    }

    /**
     * Validate và throw exception nếu không thể transition
     */
    validateTransition(
        fromStatus: TaskStatus,
        toStatus: TaskStatus,
        currentUser: AuthUser,
        taskAssigneeId?: string,
    ): void {
        if (!this.canTransition(fromStatus, toStatus, currentUser, taskAssigneeId)) {
            throw new ForbiddenException(
                `Cannot transition task from ${fromStatus} to ${toStatus}. ` +
                `Role: ${currentUser.role}, Assignee: ${taskAssigneeId === currentUser.id}`
            );
        }
    }

    /**
     * Lấy danh sách trạng thái có thể chuyển đến từ trạng thái hiện tại
     */
    getAvailableTransitions(
        currentStatus: TaskStatus,
        currentUser: AuthUser,
        taskAssigneeId?: string,
    ): TaskStatus[] {
        return this.transitions
            .filter((t) => t.from === currentStatus)
            .filter((t) => this.canTransition(t.from, t.to, currentUser, taskAssigneeId))
            .map((t) => t.to);
    }

    /**
     * Lấy thông tin về state transition rules cho frontend
     */
    getTransitionRules(): StateTransition[] {
        return this.transitions;
    }
}
