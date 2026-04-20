export type AuthUser = {
    sub: string;
    email: string;
    role: 'admin' | 'member';
};
