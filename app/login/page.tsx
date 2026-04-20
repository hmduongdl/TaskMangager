'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { loginRequest } from '@/lib/api';
import { useAuthStore } from '@/stores/auth-store';
import { useMutation } from '@tanstack/react-query';
import { AlertCircle, Lock, Mail } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function LoginPage() {
    const router = useRouter();
    const setSession = useAuthStore((state) => state.setSession);
    const [formState, setFormState] = useState({ email: '', password: '' });

    const loginMutation = useMutation({
        mutationFn: () =>
            loginRequest({
                email: formState.email,
                password: formState.password,
            }),
        onSuccess: (response) => {
            setSession(response.user, response.accessToken);
            router.push('/dashboard');
        },
    });

    return (
        <main className="bg-atmosphere relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-10">
            <div className="pointer-events-none absolute inset-0">
                <div className="absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-blue-200/40 blur-3xl" />
                <div className="absolute -right-24 top-0 h-96 w-96 rounded-full bg-indigo-200/40 blur-3xl" />
            </div>

            <Card className="glass relative z-10 w-full max-w-[480px] border-white/60 shadow-ambient">
                <CardHeader className="space-y-8 p-8 md:p-12">
                    <div className="mx-auto flex items-center gap-3">
                        <div className="rounded-xl bg-gradient-to-br from-[#0050cb] to-[#0066ff] p-2.5 text-white shadow-lg shadow-blue-700/20">
                            <AlertCircle className="h-5 w-5" />
                        </div>
                        <span className="font-headline text-2xl font-extrabold tracking-tight text-slate-900">
                            Fluid Architect
                        </span>
                    </div>
                    <div className="space-y-2 text-center">
                        <h1 className="font-headline text-3xl font-extrabold tracking-tight text-slate-900">
                            Welcome back
                        </h1>
                        <p className="text-sm text-slate-500">Access your team workspace</p>
                    </div>
                </CardHeader>

                <CardContent className="space-y-5 px-8 pb-2 md:px-12">
                    <div className="space-y-1.5">
                        <label className="ml-1 text-[11px] font-bold uppercase tracking-[0.15em] text-slate-500">
                            Email Address
                        </label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <Input
                                type="email"
                                placeholder="name@company.com"
                                className="pl-10"
                                value={formState.email}
                                onChange={(event) =>
                                    setFormState((prev) => ({ ...prev, email: event.target.value }))
                                }
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between px-1">
                            <label className="text-[11px] font-bold uppercase tracking-[0.15em] text-slate-500">
                                Password
                            </label>
                            <Link href="#" className="text-[11px] font-bold text-slate-800 hover:underline">
                                Forgot password?
                            </Link>
                        </div>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <Input
                                type="password"
                                placeholder="••••••••"
                                className="pl-10"
                                value={formState.password}
                                onChange={(event) =>
                                    setFormState((prev) => ({ ...prev, password: event.target.value }))
                                }
                            />
                        </div>
                    </div>

                    {loginMutation.isError ? (
                        <p className="text-xs font-semibold text-red-600">
                            Login failed. Please verify your email/password or backend connection.
                        </p>
                    ) : null}

                    <Button
                        className="w-full"
                        onClick={() => loginMutation.mutate()}
                        disabled={loginMutation.isPending}
                    >
                        {loginMutation.isPending ? 'Signing in...' : 'Log In to Dashboard'}
                    </Button>
                </CardContent>

                <CardFooter className="mt-8 border-t border-slate-200/70 bg-white/60 p-6 text-center">
                    <p className="w-full text-sm font-medium text-slate-500">
                        New here?{' '}
                        <Link href="#" className="font-bold text-slate-900 hover:underline">
                            Create an account
                        </Link>
                    </p>
                </CardFooter>
            </Card>
        </main>
    );
}
