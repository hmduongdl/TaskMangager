export type User = {
    id: string;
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
    deadline: Date;
    projectId: string;
};
