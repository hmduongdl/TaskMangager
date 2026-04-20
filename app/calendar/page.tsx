import Link from 'next/link';

export default function CalendarPage() {
    return (
        <main className="bg-atmosphere flex min-h-screen items-center justify-center p-6">
            <div className="glass w-full max-w-2xl rounded-3xl border border-white/70 p-10 text-center shadow-ambient">
                <h1 className="font-headline text-4xl font-extrabold tracking-tight text-slate-900">
                    Calendar View
                </h1>
                <p className="mx-auto mt-3 max-w-lg text-slate-600">
                    Lich team da co route san. O buoc tiep theo toi se gan month/week calendar va keo du lieu deadline
                    task theo project.
                </p>
                <Link href="/dashboard" className="mt-8 inline-block text-sm font-bold text-primary hover:underline">
                    Back to dashboard
                </Link>
            </div>
        </main>
    );
}
