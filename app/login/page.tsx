'use client';

import { loginRequest } from '@/lib/api';
import { useAuthStore } from '@/stores/auth-store';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function LoginPage() {
    const router = useRouter();
    const setSession = useAuthStore((state) => state.setSession);
    const [formState, setFormState] = useState({ email: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);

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
        <div className="bg-surface text-on-surface min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
            {/* Background Decoration */}
            <div className="absolute inset-0 z-0 pointer-events-none">
                <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-slate-200 opacity-40 blur-[120px] rounded-full" />
                <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-slate-100 opacity-60 blur-[120px] rounded-full" />
            </div>

            {/* Login Canvas */}
            <main className="relative z-10 w-full max-w-[480px]">
                <div className="bg-white/90 backdrop-blur-2xl rounded-xl shadow-[0_20px_50px_rgba(15,23,42,0.08)] border border-slate-200/50 overflow-hidden">
                    <div className="p-8 md:p-12">
                        {/* Brand Anchor */}
                        <div className="flex items-center justify-center gap-3 mb-12">
                            <div className="w-10 h-10 bg-slate-800 rounded-lg flex items-center justify-center shadow-lg shadow-slate-900/10">
                                <span
                                    className="material-symbols-outlined text-white"
                                    style={{ fontVariationSettings: "'FILL' 1" }}
                                >
                                    architecture
                                </span>
                            </div>
                            <span className="text-xl font-bold font-headline text-slate-900 tracking-tighter">
                                Fluid Architect
                            </span>
                        </div>

                        {/* Header */}
                        <div className="space-y-2 mb-10 text-center">
                            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 font-headline">
                                Welcome back
                            </h1>
                            <p className="text-slate-500 font-body">
                                Access your design system workspace
                            </p>
                        </div>

                        {/* Form */}
                        <form
                            className="space-y-5"
                            onSubmit={(e) => {
                                e.preventDefault();
                                loginMutation.mutate();
                            }}
                        >
                            {/* Email Field */}
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold tracking-widest text-slate-500 uppercase ml-1">
                                    Email Address
                                </label>
                                <div className="relative">
                                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]"
                                        style={{ fontSize: '20px' }}>
                                        mail
                                    </span>
                                    <input
                                        type="email"
                                        name="email"
                                        placeholder="name@company.com"
                                        className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/5 focus:border-slate-900 outline-none transition-all text-slate-900 placeholder:text-slate-400 text-sm"
                                        value={formState.email}
                                        onChange={(e) =>
                                            setFormState((prev) => ({
                                                ...prev,
                                                email: e.target.value,
                                            }))
                                        }
                                    />
                                </div>
                                {loginMutation.isError && (
                                    <p className="text-[11px] text-red-500 font-medium ml-1">
                                        Please enter a valid email address
                                    </p>
                                )}
                            </div>

                            {/* Password Field */}
                            <div className="space-y-1.5">
                                <div className="flex justify-between items-center px-1">
                                    <label className="text-[11px] font-bold tracking-widest text-slate-500 uppercase">
                                        Password
                                    </label>
                                    <Link
                                        href="#"
                                        className="text-[11px] font-bold text-slate-900 hover:underline transition-all"
                                    >
                                        Forgot password?
                                    </Link>
                                </div>
                                <div className="relative">
                                    <span
                                        className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                                        style={{ fontSize: '20px' }}
                                    >
                                        lock
                                    </span>
                                    <input
                                        className="w-full pl-11 pr-12 py-3.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-slate-900/5 focus:border-slate-900 outline-none transition-all text-slate-900 placeholder:text-slate-400 text-sm"
                                        placeholder="••••••••"
                                        type={showPassword ? "text" : "password"}
                                        required
                                        value={formState.password}
                                        onChange={(e) =>
                                            setFormState((prev) => ({
                                                ...prev,
                                                password: e.target.value,
                                            }))
                                        }
                                    />
                                    <button
                                        type="button"
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 transition-colors"
                                        onMouseDown={() => setShowPassword(true)}
                                        onMouseUp={() => setShowPassword(false)}
                                        onMouseLeave={() => setShowPassword(false)}
                                    >
                                        <span className="material-symbols-outlined text-[20px]">
                                            {showPassword ? 'visibility_off' : 'visibility'}
                                        </span>
                                    </button>
                                </div>
                                {loginMutation.isError && (
                                    <p className="text-[11px] text-red-500 font-medium ml-1">
                                        {loginMutation.error?.message || 'Invalid email or password.'}
                                    </p>
                                )}
                            </div>

                            {/* Remember Me */}
                            <div className="flex items-center gap-2 px-1 py-1">
                                <input
                                    id="remember"
                                    name="remember"
                                    type="checkbox"
                                    className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900 transition-colors cursor-pointer"
                                />
                                <label
                                    htmlFor="remember"
                                    className="text-sm font-medium text-slate-700 cursor-pointer select-none"
                                >
                                    Remember me for 30 days
                                </label>
                            </div>

                            <button
                                type="submit"
                                disabled={loginMutation.isPending}
                                className="w-full py-4 bg-slate-900 text-white font-bold rounded-lg shadow-lg shadow-slate-900/20 hover:bg-slate-800 active:scale-[0.98] transition-all duration-200 text-sm disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {loginMutation.isPending ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <span
                                            className="material-symbols-outlined animate-spin"
                                            style={{ fontSize: '18px' }}
                                        >
                                            progress_activity
                                        </span>
                                        Signing in...
                                    </span>
                                ) : (
                                    'Log In to Dashboard'
                                )}
                            </button>
                        </form>

                        {/* Divider */}
                        <div className="relative my-8">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-slate-200" />
                            </div>
                            <div className="relative flex justify-center text-[10px]">
                                <span className="px-4 bg-white text-slate-400 font-bold tracking-[0.2em] uppercase">
                                    Or secure login with
                                </span>
                            </div>
                        </div>

                        {/* Social Logins */}
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                className="flex items-center justify-center gap-2.5 py-3 px-4 border border-slate-200 hover:bg-slate-50 transition-all rounded-lg font-semibold text-sm text-slate-700"
                            >
                                <svg className="w-5 h-5" viewBox="0 0 24 24">
                                    <path
                                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                        fill="#4285F4"
                                    />
                                    <path
                                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                        fill="#34A853"
                                    />
                                    <path
                                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                        fill="#FBBC05"
                                    />
                                    <path
                                        d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                        fill="#EA4335"
                                    />
                                </svg>
                                <span>Google</span>
                            </button>
                            <button
                                type="button"
                                className="flex items-center justify-center gap-2.5 py-3 px-4 border border-slate-200 hover:bg-slate-50 transition-all rounded-lg font-semibold text-sm text-slate-700"
                            >
                                <svg className="w-5 h-5 fill-slate-900" viewBox="0 0 24 24">
                                    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.042-1.416-4.042-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                                </svg>
                                <span>GitHub</span>
                            </button>
                        </div>
                    </div>

                    {/* Footer Action */}
                    <div className="bg-slate-50 p-6 text-center border-t border-slate-100">
                        <p className="text-sm text-slate-500 font-medium">
                            New to the platform?{' '}
                            <Link href="/register" className="text-slate-900 font-bold hover:underline ml-1">
                                Create an account
                            </Link>
                        </p>
                    </div>
                </div>

                {/* System Links */}
                <div className="mt-8 flex justify-center gap-8 text-[11px] font-bold text-slate-400 tracking-[0.15em] uppercase">
                    <Link href="#" className="hover:text-slate-900 transition-colors">Privacy Policy</Link>
                    <Link href="#" className="hover:text-slate-900 transition-colors">Terms of Use</Link>
                    <Link href="#" className="hover:text-slate-900 transition-colors">Contact Support</Link>
                </div>
            </main>

            {/* Editorial Sidebar — xl screens only */}
            <aside className="hidden xl:block absolute right-12 top-1/2 -translate-y-1/2 w-80 space-y-8 pointer-events-none">
                <div className="bg-white/40 backdrop-blur-md p-6 rounded-xl space-y-4 border border-slate-200/30">
                    <div className="flex items-center gap-3">
                        <div className="w-1.5 h-6 bg-slate-900 rounded-full" />
                        <h3 className="text-lg font-bold text-slate-900 font-headline">Flow over Friction</h3>
                    </div>
                    <p className="text-sm text-slate-500 leading-relaxed">
                        Experience a professional workspace designed for high-performance teams and authoritative brand focus.
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex -space-x-3 overflow-hidden">
                        <div className="flex items-center justify-center h-10 w-10 rounded-full bg-slate-200 text-slate-600 text-xs font-bold border-2 border-white">JD</div>
                        <div className="flex items-center justify-center h-10 w-10 rounded-full bg-slate-300 text-slate-700 text-xs font-bold border-2 border-white">MK</div>
                        <div className="flex items-center justify-center h-10 w-10 rounded-full bg-slate-400 text-white text-xs font-bold border-2 border-white">AL</div>
                        <div className="flex items-center justify-center h-10 w-10 rounded-full bg-slate-100 text-slate-900 text-xs font-bold border border-slate-200">2k</div>
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 tracking-wider">TRUSTED BY 2,000+ TEAMS</span>
                </div>
            </aside>
        </div>
    );
}
