export type User = {
    id: string;
    email: string;
    name: string;
    avatar: string;
    role: 'admin' | 'member';
};

export type Task = {
    id: string;
    title: string;
    description: string;
    status: 'todo' | 'in-progress' | 'done';
    priority: 'low' | 'medium' | 'high';
    assigneeId: string;
    dueDate: string | null;
    projectId: string;
};

export type LoginPayload = {
    email: string;
    password: string;
};

export type RegisterPayload = {
    email: string;
    password: string;
    fullName: string;
};

export type AuthResponse = {
    accessToken: string;
    user: User;
};
