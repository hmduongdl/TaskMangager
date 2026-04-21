import { AuthResponse, LoginPayload, Task } from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3000/api';

export async function loginRequest(payload: LoginPayload): Promise<AuthResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        let errorMessage = 'Login failed';
        try {
            const errorData = await response.json();
            if (errorData && errorData.message) {
                errorMessage = Array.isArray(errorData.message) ? errorData.message[0] : errorData.message;
            }
        } catch (e) {
            // ignore
        }
        throw new Error(errorMessage);
    }

    const raw = (await response.json()) as {
        accessToken: string;
        user: {
            id: string;
            email: string;
            fullName: string;
            avatar: string | null;
            role: 'admin' | 'member';
        };
    };

    return {
        accessToken: raw.accessToken,
        user: {
            id: raw.user.id,
            email: raw.user.email,
            name: raw.user.fullName,
            avatar: raw.user.avatar ?? '',
            role: raw.user.role,
        },
    };
}

export async function registerRequest(payload: import('@/types').RegisterPayload): Promise<AuthResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        let errorMessage = 'Registration failed';
        try {
            const errorData = await response.json();
            if (errorData && errorData.message) {
                errorMessage = Array.isArray(errorData.message) ? errorData.message[0] : errorData.message;
            }
        } catch (e) {
            // ignore
        }
        throw new Error(errorMessage);
    }

    const raw = (await response.json()) as {
        accessToken: string;
        user: {
            id: string;
            email: string;
            fullName: string;
            avatar: string | null;
            role: 'admin' | 'member';
        };
    };

    return {
        accessToken: raw.accessToken,
        user: {
            id: raw.user.id,
            email: raw.user.email,
            name: raw.user.fullName,
            avatar: raw.user.avatar ?? '',
            role: raw.user.role,
        },
    };
}

export async function getTasksRequest(token: string | null): Promise<Task[]> {
    if (!token) {
        return [];
    }

    const response = await fetch(`${API_BASE_URL}/tasks`, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
    });

    if (!response.ok) {
        throw new Error('Failed to fetch tasks');
    }

    return response.json() as Promise<Task[]>;
}
