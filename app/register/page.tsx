'use client';

import { registerRequest } from '@/lib/api';
import { useAuthStore } from '@/stores/auth-store';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

// ─── Password strength rules ─────────────────────────────────────────────────
const PASSWORD_RULES = [
    { id: 'length',    label: 'At least 8 characters',            test: (p: string) => p.length >= 8 },
    { id: 'uppercase', label: 'At least one uppercase letter (A–Z)', test: (p: string) => /[A-Z]/.test(p) },
    { id: 'lowercase', label: 'At least one lowercase letter (a–z)', test: (p: string) => /[a-z]/.test(p) },
    { id: 'number',    label: 'At least one number (0–9)',         test: (p: string) => /[0-9]/.test(p) },
    { id: 'special',   label: 'At least one special character (!@#$…)', test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

// ─── Human-readable API error messages ──────────────────────────────────────
function mapApiError(message: string): string {
    const m = message.toLowerCase();
    if (m.includes('email is already') || m.includes('already in use') || m.includes('duplicate') || m.includes('conflict'))
        return '📧 This email address is already registered. Try signing in instead.';
    if (m.includes('email') && (m.includes('invalid') || m.includes('must be an email')))
        return '📧 Please enter a valid email address (e.g. user@example.com).';
    if (m.includes('password') && (m.includes('short') || m.includes('longer') || m.includes('least 8')))
        return '🔑 Password is too short — it must be at least 8 characters.';
    if (m.includes('fullname') || m.includes('full_name') || m.includes('name'))
        return '👤 Full name is required and cannot be empty.';
    if (m.includes('network') || m.includes('fetch') || m.includes('failed to fetch'))
        return '🌐 Cannot reach the server. Make sure the backend is running and try again.';
    if (m.includes('500') || m.includes('internal'))
        return '⚠️ Something went wrong on our end. Please try again in a moment.';
    if (m.includes('403') || m.includes('forbidden'))
        return '🔒 Access denied. Please check your information and try again.';
    return `❌ ${message}`;
}

export default function RegisterPage() {
    const router = useRouter();
    const setSession = useAuthStore((state) => state.setSession);

    const [formState, setFormState] = useState({
        fullName: '', email: '', password: '', confirmPassword: '', terms: false,
    });
    const [touched, setTouched] = useState({
        fullName: false, email: false, password: false, confirmPassword: false,
    });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [apiError, setApiError] = useState('');

    // ── derived validation ──────────────────────────────────────────────────
    const passwordRuleResults = useMemo(
        () => PASSWORD_RULES.map((r) => ({ ...r, passed: r.test(formState.password) })),
        [formState.password]
    );
    const passwordStrength = passwordRuleResults.filter((r) => r.passed).length; // 0‥5
    const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'][passwordStrength];
    const strengthColor = ['', '#ef4444', '#f97316', '#eab308', '#22c55e', '#0050cb'][passwordStrength];

    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formState.email);
    const fullNameValid = formState.fullName.trim().length >= 2;
    const passwordValid = passwordStrength >= 3; // at least "Good"
    const confirmMatch = formState.confirmPassword.length > 0 && formState.password === formState.confirmPassword;

    // border colour helpers
    const fieldBorder = (valid: boolean, isTouched: boolean) => {
        if (!isTouched || !formState['' as keyof typeof formState]) return 'border-slate-200';
        return valid ? 'border-green-400 focus:border-green-500 focus:ring-green-400/30' : 'border-red-300 focus:border-red-400 focus:ring-red-300/30';
    };
    const inputClass = (valid: boolean, isTouched: boolean) =>
        `w-full bg-slate-50 border rounded-xl px-4 py-3.5 text-slate-900 placeholder:text-slate-400 outline-none transition-all duration-200 text-sm focus:ring-2 ${isTouched ? (valid ? 'border-green-400 focus:border-green-500 focus:ring-green-400/30' : 'border-red-300 focus:border-red-400 focus:ring-red-300/20') : 'border-slate-200 focus:border-primary focus:ring-primary/30'}`;

    const registerMutation = useMutation({
        mutationFn: () =>
            registerRequest({ fullName: formState.fullName, email: formState.email, password: formState.password }),
        onSuccess: (response) => {
            setSession(response.user, response.accessToken);
            router.push('/dashboard');
        },
        onError: (err: Error) => {
            setApiError(mapApiError(err.message));
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setApiError('');
        setTouched({ fullName: true, email: true, password: true, confirmPassword: true });

        if (!fullNameValid) return;
        if (!emailValid) return;
        if (!passwordValid) { setApiError('🔑 Your password is not strong enough. Please follow the checklist below.'); return; }
        if (!confirmMatch) { setApiError('🔑 Passwords do not match. Please re-enter them.'); return; }
        if (!formState.terms) { setApiError('☑️ Please accept the Terms and Conditions to continue.'); return; }

        registerMutation.mutate();
    };

    return (
        <div className="bg-surface font-body text-on-surface min-h-screen flex items-center justify-center p-6 md:p-12 relative overflow-hidden">
            <main className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-12 items-center z-10 relative">
                {/* Branding */}
                <section className="hidden lg:flex flex-col justify-center space-y-10 pr-12">
                    <div className="space-y-4">
                        <span className="text-primary font-headline font-bold tracking-widest text-sm uppercase">Fluid Architect</span>
                        <h1 className="text-6xl font-headline font-extrabold text-on-surface leading-[1.1] tracking-tight">
                            Build your <span className="text-primary">vision</span> with precision.
                        </h1>
                        <p className="text-on-surface-variant text-lg max-w-md leading-relaxed">
                            Experience a workspace designed for focus. Tonal depth meets cinematic utility for the modern professional.
                        </p>
                    </div>
                    <div className="relative w-full aspect-[4/3] rounded-[4rem] overflow-hidden shadow-2xl">
                        <img alt="Workspace inspiration" className="object-cover w-full h-full"
                            src="https://lh3.googleusercontent.com/aida-public/AB6AXuAHLQ_tnWlg-q2kd5If5gUGItoB-VuWed6p5orMbry-75QooK_nxgjz2S_Rlnbp990OhJ7CjOp0s3Cp0W4nlSYLKKwac69GOlsizsmvsrlY8FWwsF74ZryA6gY-GppWFPBiJvg9xGd9Flm82dgnPu6LXVy6_OHfYptrzV9ikpSvGHDA7uGJuh-UpPjvsHYjLfjK_rwX9xz82NQHUnx0yz0lrBP2LgGjKrM8p9D1-SaqbD7B3_mCEeibBSUB_vdDGPLNnqydZnnLcMU" />
                        <div className="absolute inset-0 bg-primary/10 mix-blend-multiply" />
                    </div>
                </section>

                {/* Card */}
                <section className="flex justify-center w-full">
                    <div className="w-full max-w-md bg-white rounded-[3rem] p-8 md:p-12 shadow-[0_20px_40px_rgba(19,27,46,0.06)] relative overflow-hidden">
                        <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-100 rounded-full blur-3xl" />
                        <div className="relative z-10">
                            {/* Header */}
                            <header className="mb-8">
                                <div className="flex items-center gap-2 mb-6 lg:hidden">
                                    <span className="material-symbols-outlined text-primary text-3xl">architecture</span>
                                    <span className="font-headline font-extrabold text-2xl text-primary tracking-tight">Fluid Architect</span>
                                </div>
                                <h2 className="text-3xl font-headline font-bold text-slate-900 tracking-tight mb-2">Create Account</h2>
                                <p className="text-slate-500 font-medium">Join the elite ecosystem of builders.</p>
                            </header>

                            <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                                {/* Full Name */}
                                <div className="space-y-1.5">
                                    <label className="block text-xs font-headline font-bold text-slate-500 uppercase tracking-wider px-1">Full Name</label>
                                    <input
                                        className={inputClass(fullNameValid, touched.fullName)}
                                        placeholder="Alex Sterling"
                                        type="text"
                                        value={formState.fullName}
                                        onChange={(e) => { setFormState({ ...formState, fullName: e.target.value }); setTouched({ ...touched, fullName: true }); }}
                                        onBlur={() => setTouched({ ...touched, fullName: true })}
                                    />
                                    {touched.fullName && !fullNameValid && (
                                        <p className="text-xs text-red-500 font-medium px-1">👤 Name must be at least 2 characters.</p>
                                    )}
                                </div>

                                {/* Email */}
                                <div className="space-y-1.5">
                                    <label className="block text-xs font-headline font-bold text-slate-500 uppercase tracking-wider px-1">Email Address</label>
                                    <input
                                        className={inputClass(emailValid, touched.email)}
                                        placeholder="alex@fluidarchitect.com"
                                        type="email"
                                        value={formState.email}
                                        onChange={(e) => { setFormState({ ...formState, email: e.target.value }); setTouched({ ...touched, email: true }); }}
                                        onBlur={() => setTouched({ ...touched, email: true })}
                                    />
                                    {touched.email && !emailValid && (
                                        <p className="text-xs text-red-500 font-medium px-1">📧 Please enter a valid email address.</p>
                                    )}
                                </div>

                                {/* Password */}
                                <div className="space-y-1.5">
                                    <label className="block text-xs font-headline font-bold text-slate-500 uppercase tracking-wider px-1">Password</label>
                                    <div className="relative">
                                        <input
                                            className={`${inputClass(passwordValid, touched.password)} pr-12`}
                                            placeholder="••••••••"
                                            type={showPassword ? 'text' : 'password'}
                                            value={formState.password}
                                            onChange={(e) => { setFormState({ ...formState, password: e.target.value }); setTouched({ ...touched, password: true }); }}
                                            onBlur={() => setTouched({ ...touched, password: true })}
                                        />
                                        <button type="button"
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary transition-colors select-none"
                                            onMouseDown={() => setShowPassword(true)}
                                            onMouseUp={() => setShowPassword(false)}
                                            onMouseLeave={() => setShowPassword(false)}>
                                            <span className="material-symbols-outlined text-[20px]">{showPassword ? 'visibility_off' : 'visibility'}</span>
                                        </button>
                                    </div>

                                    {/* Strength bar */}
                                    {formState.password.length > 0 && (
                                        <div className="space-y-2 pt-1">
                                            <div className="flex gap-1">
                                                {[1, 2, 3, 4, 5].map((i) => (
                                                    <div key={i} className="flex-1 h-1 rounded-full transition-all duration-300"
                                                        style={{ backgroundColor: i <= passwordStrength ? strengthColor : '#e2e8f0' }} />
                                                ))}
                                            </div>
                                            {strengthLabel && (
                                                <p className="text-xs font-bold px-1" style={{ color: strengthColor }}>
                                                    {strengthLabel} password
                                                </p>
                                            )}
                                        </div>
                                    )}

                                    {/* Password rules checklist */}
                                    {(touched.password || formState.password.length > 0) && (
                                        <div className="bg-slate-50 rounded-xl p-3 space-y-1.5 border border-slate-100 mt-2">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Password requirements</p>
                                            {passwordRuleResults.map((rule) => (
                                                <div key={rule.id} className="flex items-center gap-2">
                                                    <span className={`material-symbols-outlined text-[16px] transition-colors ${rule.passed ? 'text-green-500' : 'text-slate-300'}`}
                                                        style={{ fontVariationSettings: rule.passed ? "'FILL' 1" : "'FILL' 0" }}>
                                                        {rule.passed ? 'check_circle' : 'radio_button_unchecked'}
                                                    </span>
                                                    <span className={`text-xs transition-colors ${rule.passed ? 'text-green-600 font-semibold' : 'text-slate-500'}`}>
                                                        {rule.label}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Confirm Password */}
                                <div className="space-y-1.5">
                                    <label className="block text-xs font-headline font-bold text-slate-500 uppercase tracking-wider px-1">Confirm Password</label>
                                    <div className="relative">
                                        <input
                                            className={`${inputClass(confirmMatch, touched.confirmPassword)} pr-12`}
                                            placeholder="••••••••"
                                            type={showConfirmPassword ? 'text' : 'password'}
                                            value={formState.confirmPassword}
                                            onChange={(e) => { setFormState({ ...formState, confirmPassword: e.target.value }); setTouched({ ...touched, confirmPassword: true }); }}
                                            onBlur={() => setTouched({ ...touched, confirmPassword: true })}
                                        />
                                        <button type="button"
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary transition-colors select-none"
                                            onMouseDown={() => setShowConfirmPassword(true)}
                                            onMouseUp={() => setShowConfirmPassword(false)}
                                            onMouseLeave={() => setShowConfirmPassword(false)}>
                                            <span className="material-symbols-outlined text-[20px]">{showConfirmPassword ? 'visibility_off' : 'visibility'}</span>
                                        </button>
                                    </div>
                                    {touched.confirmPassword && formState.confirmPassword.length > 0 && !confirmMatch && (
                                        <p className="text-xs text-red-500 font-medium px-1">🔑 Passwords do not match.</p>
                                    )}
                                    {touched.confirmPassword && confirmMatch && (
                                        <p className="text-xs text-green-600 font-semibold px-1 flex items-center gap-1">
                                            <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                                            Passwords match!
                                        </p>
                                    )}
                                </div>

                                {/* API / Validation error banner */}
                                {apiError && (
                                    <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                                        <span className="material-symbols-outlined text-red-500 text-[18px] mt-0.5 shrink-0">error</span>
                                        <p className="text-sm text-red-600 font-medium">{apiError}</p>
                                    </div>
                                )}

                                {/* Terms */}
                                <div className="flex items-start gap-3 py-2 px-1">
                                    <div className="flex items-center h-5">
                                        <input id="terms" type="checkbox"
                                            className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary/20 bg-slate-50 transition-all cursor-pointer"
                                            checked={formState.terms}
                                            onChange={(e) => setFormState({ ...formState, terms: e.target.checked })} />
                                    </div>
                                    <label className="text-sm text-slate-600 leading-tight cursor-pointer select-none" htmlFor="terms">
                                        I agree to <Link className="text-primary font-semibold hover:underline" href="#">Terms and Conditions</Link> and the{' '}
                                        <Link className="text-primary font-semibold hover:underline" href="#">Privacy Policy</Link>.
                                    </label>
                                </div>

                                {/* Submit */}
                                <button type="submit"
                                    disabled={registerMutation.isPending}
                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-headline font-bold py-4 rounded-xl shadow-lg shadow-blue-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 text-sm disabled:opacity-70 disabled:cursor-not-allowed disabled:scale-100">
                                    {registerMutation.isPending ? (
                                        <span className="flex items-center justify-center gap-2">
                                            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                                            </svg>
                                            Creating Account...
                                        </span>
                                    ) : 'Create Account'}
                                </button>
                            </form>

                            {/* Divider */}
                            <div className="relative my-8">
                                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
                                <div className="relative flex justify-center text-xs">
                                    <span className="bg-white px-4 text-slate-400 font-medium uppercase tracking-wider">Or continue with</span>
                                </div>
                            </div>

                            {/* Social */}
                            <div className="grid grid-cols-2 gap-4">
                                <button type="button" className="flex items-center justify-center gap-3 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold py-3.5 px-4 rounded-xl transition-all duration-200 text-sm">
                                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                                    </svg>
                                    <span>Google</span>
                                </button>
                                <button type="button" className="flex items-center justify-center gap-3 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold py-3.5 px-4 rounded-xl transition-all duration-200 text-sm">
                                    <svg className="w-5 h-5 fill-slate-900" viewBox="0 0 24 24">
                                        <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.042-1.416-4.042-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                                    </svg>
                                    <span>GitHub</span>
                                </button>
                            </div>

                            <footer className="mt-8 text-center">
                                <p className="text-slate-500 font-medium text-sm">
                                    Already have an account?{' '}
                                    <Link className="text-primary font-bold hover:underline" href="/login">Sign In</Link>
                                </p>
                            </footer>
                        </div>
                    </div>
                </section>
            </main>

            <div className="absolute top-20 right-20 w-64 h-64 bg-blue-500/10 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-10 left-10 w-96 h-96 bg-blue-600/5 rounded-full blur-[140px] pointer-events-none" />
        </div>
    );
}
