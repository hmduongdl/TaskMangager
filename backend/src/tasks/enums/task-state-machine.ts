import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { UserRoleType } from '../../common/types/auth-user.type';
import { TaskStatus } from './task-status.enum';

/**
 * State Machine cho Task:
 *
 *  [todo] ──────────────────► [in_progress] ──► [review] ──► [done]
 *    │                              │                │           │
 *    └──────────────────────────────┴────────────────┴───────────┘
 *                         cancelled (MANAGER+ bất kỳ lúc nào)
 *
 *  done → in_progress  (MANAGER+ reopen)
 */
interface TransitionRule {
    allowedRoles: UserRoleType[];
    nextStates: TaskStatus[];
}

const ROLE_LEVEL: Record<string, number> = {
    super_admin: 4, admin: 4,
    manager: 3,
    staff: 2, member: 2,
    guest: 1,
};

function hasMinRole(userRole: UserRoleType, minRole: UserRoleType): boolean {
    return (ROLE_LEVEL[userRole] ?? 0) >= (ROLE_LEVEL[minRole] ?? 0);
}

const TRANSITIONS: Record<TaskStatus, TransitionRule> = {
    [TaskStatus.TODO]: {
        allowedRoles: ['manager', 'staff', 'super_admin', 'admin', 'member'],
        nextStates: [TaskStatus.IN_PROGRESS, TaskStatus.CANCELLED],
    },
    [TaskStatus.IN_PROGRESS]: {
        allowedRoles: ['manager', 'staff', 'super_admin', 'admin', 'member'],
        nextStates: [TaskStatus.REVIEW, TaskStatus.CANCELLED],
    },
    [TaskStatus.REVIEW]: {
        // Chỉ MANAGER+ mới được duyệt (approve hoặc reject về in_progress)
        allowedRoles: ['manager', 'super_admin', 'admin'],
        nextStates: [TaskStatus.DONE, TaskStatus.IN_PROGRESS, TaskStatus.CANCELLED],
    },
    [TaskStatus.DONE]: {
        allowedRoles: ['manager', 'super_admin', 'admin'],
        nextStates: [TaskStatus.IN_PROGRESS],
    },
    [TaskStatus.CANCELLED]: {
        allowedRoles: ['manager', 'super_admin', 'admin'],
        nextStates: [TaskStatus.TODO],
    },
};

/**
 * Validate xem một transition có hợp lệ không.
 * Throws BadRequestException hoặc ForbiddenException nếu không hợp lệ.
 */
export function validateTransition(
    currentStatus: TaskStatus,
    nextStatus: TaskStatus,
    userRole: UserRoleType,
    isAssignee: boolean,
): void {
    const rule = TRANSITIONS[currentStatus];

    if (!rule) {
        throw new BadRequestException(`Trạng thái hiện tại không hợp lệ: ${currentStatus}`);
    }

    if (!rule.nextStates.includes(nextStatus)) {
        throw new BadRequestException(
            `Không thể chuyển từ "${currentStatus}" sang "${nextStatus}". ` +
            `Các trạng thái tiếp theo hợp lệ: ${rule.nextStates.join(', ')}`,
        );
    }

    // Kiểm tra quyền: user phải có role trong allowedRoles
    const isAllowed = rule.allowedRoles.some((r) => hasMinRole(userRole, r as UserRoleType));

    // Staff chỉ được transition task nếu họ là assignee
    if (hasMinRole(userRole, 'staff') && !hasMinRole(userRole, 'manager')) {
        if (!isAssignee) {
            throw new ForbiddenException(
                'Bạn chỉ có thể cập nhật trạng thái task được assign cho bạn.',
            );
        }
    }

    if (!isAllowed) {
        throw new ForbiddenException(
            `Role "${userRole}" không có quyền thực hiện transition này.`,
        );
    }
}

export { TRANSITIONS };
