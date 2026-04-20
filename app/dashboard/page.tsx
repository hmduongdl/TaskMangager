'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { getTasksRequest } from '@/lib/api';
import { useAuthStore } from '@/stores/auth-store';
import { useQuery } from '@tanstack/react-query';
import {
    Bell,
    Calendar,
    KanbanSquare,
    LayoutDashboard,
    Search,
    User,
    Users,
} from 'lucide-react';
import Link from 'next/link';

const sidebarItems = [
    { label: 'Overview', icon: LayoutDashboard, href: '/dashboard', active: true },
    { label: 'Task Board', icon: KanbanSquare, href: '/dashboard' },
    { label: 'Calendar', icon: Calendar, href: '/calendar' },
    { label: 'Team', icon: Users, href: '/dashboard' },
];

export default function DashboardPage() {
    const user = useAuthStore((state) => state.user);
    const token = useAuthStore((state) => state.token);

    const tasksQuery = useQuery({
        queryKey: ['tasks'],
        queryFn: () => getTasksRequest(token),
        enabled: Boolean(token),
    });

    const tasks = tasksQuery.data ?? [];
    const doneCount = tasks.filter((task) => task.status === 'done').length;
    const inProgressCount = tasks.filter((task) => task.status === 'in-progress').length;
    const overdueCount = tasks.filter((task) => {
        if (!task.dueDate) {
            return false;
        }
        return new Date(task.dueDate).getTime() < Date.now() && task.status !== 'done';
    }).length;

    return (
        <main className="min-h-screen bg-atmosphere md:flex">
            <aside className="hidden h-screen w-72 shrink-0 flex-col justify-between bg-[#f2f3ff] px-5 py-6 md:flex">
                <div>
                    <div className="mb-10 px-2">
                        <h2 className="font-headline text-2xl font-extrabold tracking-tight text-primary">
                            Fluid Architect
                        </h2>
                        <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500">
                            Premium Workspace
                        </p>
                    </div>

                    <nav className="space-y-2">
                        {sidebarItems.map((item) => (
                            <Link
                                key={item.label}
                                href={item.href}
                                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${item.active
                                        ? 'bg-[#eaedff] text-primary'
                                        : 'text-slate-500 hover:bg-[#eaedff]/70'
                                    }`}
                            >
                                <item.icon className="h-4 w-4" />
                                <span className="font-headline tracking-tight">{item.label}</span>
                            </Link>
                        ))}
                    </nav>
                </div>

                <Button>New Project</Button>
            </aside>

            <section className="flex-1 pb-20 md:pb-6">
                <header className="glass sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/60 px-4 md:px-8">
                    <div className="relative w-full max-w-md">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <Input className="rounded-full border-none bg-[#f2f3ff] pl-10" placeholder="Search tasks" />
                    </div>

                    <div className="ml-4 flex items-center gap-3">
                        <button className="rounded-full p-2 text-slate-600 hover:bg-slate-100">
                            <Bell className="h-5 w-5" />
                        </button>
                        <div className="hidden text-right sm:block">
                            <p className="text-xs font-bold text-slate-900">{user?.name ?? 'Guest User'}</p>
                            <p className="text-[11px] text-slate-500">{user?.role ?? 'member'}</p>
                        </div>
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#eaedff] text-primary">
                            <User className="h-5 w-5" />
                        </div>
                    </div>
                </header>

                <div className="mx-auto w-full max-w-7xl space-y-8 p-4 md:p-8">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <MetricCard title="Total Tasks" value={String(tasks.length)} />
                        <MetricCard title="Completed" value={String(doneCount)} />
                        <MetricCard title="In Progress" value={String(inProgressCount)} />
                        <MetricCard title="Overdue" value={String(overdueCount)} />
                    </div>

                    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
                        <Card className="border-slate-200/70">
                            <CardHeader className="flex flex-row items-end justify-between">
                                <div>
                                    <CardTitle className="font-headline text-2xl">Active Tasks</CardTitle>
                                    <p className="text-sm text-slate-500">Live data from Nest API</p>
                                </div>
                                <Badge variant="soft">{tasks.length} items</Badge>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {tasksQuery.isLoading ? <p className="text-sm text-slate-500">Loading tasks...</p> : null}
                                {tasksQuery.isError ? (
                                    <p className="text-sm font-medium text-red-600">
                                        Cannot fetch tasks. Check backend auth token or server status.
                                    </p>
                                ) : null}
                                {!tasksQuery.isLoading && tasks.length === 0 ? (
                                    <p className="text-sm text-slate-500">
                                        No tasks yet. Create one from backend API to see dashboard activity.
                                    </p>
                                ) : null}

                                {tasks.map((task) => (
                                    <div
                                        key={task.id}
                                        className="rounded-2xl bg-[#f8f9ff] px-4 py-3 transition hover:shadow-md"
                                    >
                                        <div className="mb-2 flex items-center justify-between gap-3">
                                            <p className="font-headline text-base font-bold text-slate-900">{task.title}</p>
                                            <Badge>{task.status}</Badge>
                                        </div>
                                        <p className="line-clamp-2 text-sm text-slate-500">{task.description || 'No description'}</p>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>

                        <Card className="border-slate-200/70 bg-[#eaedff]">
                            <CardHeader>
                                <CardTitle className="font-headline text-xl">Quick Focus</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <QuickRow label="Urgent" value={`${overdueCount}`} />
                                <QuickRow label="This Week" value={`${tasks.length}`} />
                                <QuickRow label="Assignees" value="Team" />
                                <Link href="/calendar" className="block pt-2 text-sm font-bold text-primary hover:underline">
                                    Open Calendar View
                                </Link>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </section>
        </main>
    );
}

function MetricCard({ title, value }: { title: string; value: string }) {
    return (
        <Card className="border-slate-200/70">
            <CardContent className="p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-500">{title}</p>
                <p className="font-headline text-3xl font-black tracking-tight text-slate-900">{value}</p>
            </CardContent>
        </Card>
    );
}

function QuickRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center justify-between rounded-xl bg-white/60 px-3 py-2 text-sm">
            <span className="font-semibold text-slate-600">{label}</span>
            <span className="font-bold text-slate-900">{value}</span>
        </div>
    );
}
