export type UserRoleType =
    | 'super_admin'
    | 'manager'
    | 'staff'
    | 'guest'
    | 'admin'    // legacy
    | 'member';  // legacy

export type AuthUser = {
    sub: string;
    email: string;
    role: UserRoleType;
};
