import { SetMetadata } from '@nestjs/common';
import { UserRoleType } from '../types/auth-user.type';

export const ROLES_KEY = 'roles';

/**
 * Decorator để gán role tối thiểu cần có cho một endpoint.
 * Dùng theo hierarchy: super_admin > manager > staff > guest
 *
 * @example @Roles('manager')  // manager và super_admin đều được phép
 */
export const Roles = (...roles: UserRoleType[]) => SetMetadata(ROLES_KEY, roles);
