import { Link } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';
import { LocaleToggle } from '@/components/pengadaan/locale-toggle';
import { ThemeToggle } from '@/components/pengadaan/theme-toggle';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="relative flex min-h-svh flex-col items-center justify-center bg-background p-6 md:p-10">
            <div
                aria-hidden="true"
                className="ledger-grid-bg pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_40%,#000_25%,transparent_100%)] opacity-50"
            />

            <div className="fixed top-4 right-4 z-20 flex items-center gap-2">
                <LocaleToggle compact />
                <ThemeToggle />
            </div>

            <div className="shadow-raised relative z-10 w-full max-w-md rounded-xl border border-border bg-card p-7 sm:p-8">
                <div className="flex flex-col gap-7">
                    <div className="flex flex-col items-center gap-3">
                        <Link
                            href={home()}
                            className="flex items-center gap-2.5 font-semibold tracking-tight text-foreground"
                        >
                            <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
                                <ShieldCheck
                                    className="size-4.5"
                                    aria-hidden="true"
                                />
                            </span>
                            <span className="text-base">Pengadaan</span>
                        </Link>

                        <div className="space-y-1.5 text-center">
                            <h1 className="font-display text-2xl font-medium tracking-tight text-foreground">
                                {title}
                            </h1>
                            <p className="text-center text-sm text-muted-foreground">
                                {description}
                            </p>
                        </div>
                    </div>
                    {children}
                </div>
            </div>
        </div>
    );
}
