import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { AuthUser, UserRoleType } from '../types/auth-user.type';

/**
 * Hierarchy: super_admin=4 > manager=3 > staff=2 > guest=1
 * Legacy: admin=4, member=2
 *
 * Guard này kiểm tra user có đủ cấp bậc không.
 * Phải dùng kết hợp với JwtAuthGuard.
 */
const ROLE_LEVEL: Record<string, number> = {
    super_admin: 4,
    admin: 4,      // legacy alias
    manager: 3,
    staff: 2,
    member: 2,     // legacy alias
    guest: 1,
};

@Injectable()
export class RolesGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const requiredRoles = this.reflector.getAllAndOverride<UserRoleType[]>(
            ROLES_KEY,
            [context.getHandler(), context.getClass()],
        );

        // Nếu không có @Roles() thì cho phép mọi user đã đăng nhập
        if (!requiredRoles || requiredRoles.length === 0) {
            return true;
        }

        const { user } = context.switchToHttp().getRequest<{ user: AuthUser }>();
        if (!user) return false;

        // Lấy level tối thiểu cần có trong danh sách @Roles()
        const minRequired = Math.min(
            ...requiredRoles.map((r) => ROLE_LEVEL[r] ?? 0),
        );

        return (ROLE_LEVEL[user.role] ?? 0) >= minRequired;
    }
}
