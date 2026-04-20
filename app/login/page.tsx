'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { loginRequest } from '@/lib/api';
import { useAuthStore } from '@/stores/auth-store';
import { useMutation } from '@tanstack/react-query';
import { Lock, Mail } from 'lucide-react';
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
        <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-10" style={{ background: '#f8fafc' }}>
            <div className="pointer-events-none absolute inset-0 z-0">
                <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-slate-200 opacity-40 blur-[120px] rounded-full" />
                <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-slate-100 opacity-60 blur-[120px] rounded-full" />
            </div>

            <Card className="relative z-10 w-full max-w-[480px] bg-white/90 backdrop-blur-2xl border-slate-200/50 shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
                <CardHeader className="space-y-12 p-8 md:p-12">
                    <div className="mx-auto flex items-center gap-3">
                        <div className="w-10 h-10 bg-slate-800 rounded-lg flex items-center justify-center shadow-lg shadow-slate-900/10">
                            <span className="material-symbols-outlined text-white" style={{ fontVariationSettings: "'FILL' 1" }}>architecture</span>
                        </div>
                        <span className="font-headline text-xl font-bold tracking-tighter text-slate-900">
                            Fluid Architect
                        </span>
                    </div>
                    <div className="space-y-2 text-center">
                        <h1 className="font-headline text-3xl font-extrabold tracking-tight text-slate-900">
                            Welcome back
                        </h1>
                        <p className="text-slate-500 font-body">Access your design system workspace</p>
                </CardHeader>

                <CardContent className="space-y-5 px-8 pb-2 md:px-12">
                    <div className="space-y-1.5">
                        <label className="ml-1 text-[11px] font-bold uppercase tracking-widest text-slate-500">
                            Email Address
                        </label>
                        <div className="relative">
                            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">mail</span>
                            <Input
                                type="email"
                                placeholder="name@company.com"
                                className="pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/5 focus:border-slate-900 transition-all text-slate-900 placeholder:text-slate-400 text-sm"
                                setFormState((prev) => ({...prev, email: event.target.value }))
                                }
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between px-1">
                            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                                Password
                            </label>
                            <Link href="#" className="text-[11px] font-bold text-slate-900 hover:underline">
                                Forgot password?
                            </Link>
                        </div>
                        <div className="relative">
                            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">lock</span>
                            <Input
                                type="password"
                                placeholder="••••••••"
                                className="pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/5 focus:border-slate-900 transition-all text-slate-900 placeholder:text-slate-400 text-sm"
                                setFormState((prev) => ({...prev, password: event.target.value }))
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
