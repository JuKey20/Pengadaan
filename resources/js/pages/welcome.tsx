import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    Check,
    CheckCircle2,
    FileSpreadsheet,
    Lock,
    Play,
    RotateCcw,
    ShieldCheck,
    Unlock,
    X,
} from 'lucide-react';
import type { CSSProperties } from 'react';
import { useState } from 'react';
import { LocaleToggle } from '@/components/pengadaan/locale-toggle';
import { ThemeToggle } from '@/components/pengadaan/theme-toggle';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

type LandingPlan = {
    code: 'starter' | 'growth' | 'scale';
    name: string;
    max_users: number;
    max_depts: number;
    max_pos: number;
    price_idr: number;
    price_usd: number;
};

type WelcomeProps = {
    plans: LandingPlan[];
};

const BASE_ALLOCATED = 85_000_000;
const BASE_SPENT = 12_000_000;
const BASE_COMMITTED = 16_305_000;

export default function Welcome({ plans }: WelcomeProps) {
    const { auth, locale } = usePage().props;
    const { t, formatCurrency } = useTranslation();

    const [currency, setCurrency] = useState<'IDR' | 'USD'>(
        locale === 'en' ? 'USD' : 'IDR',
    );
    const [demoLoading, setDemoLoading] = useState(false);

    // Interactive Hero Playground state
    const [playgroundTab, setPlaygroundTab] = useState<'budget' | 'match'>(
        'budget',
    );
    const [simPrAmount, setSimPrAmount] = useState<number>(0);
    const [simGrnResolved, setSimGrnResolved] = useState<boolean>(false);

    const committedTotal = BASE_COMMITTED + simPrAmount;
    const usedTotal = BASE_SPENT + committedTotal;
    const availableTotal = BASE_ALLOCATED - usedTotal;
    const utilizationPct = Math.round((usedTotal / BASE_ALLOCATED) * 100);
    const spentBarPct = Math.min(100, (BASE_SPENT / BASE_ALLOCATED) * 100);
    const committedBarPct = Math.min(
        100 - spentBarPct,
        (committedTotal / BASE_ALLOCATED) * 100,
    );

    const budgetState: 'safe' | 'warn' | 'over' =
        utilizationPct > 100 ? 'over' : utilizationPct >= 80 ? 'warn' : 'safe';

    const handleInstantDemo = (): void => {
        if (demoLoading) {
            return;
        }
        setDemoLoading(true);
        router.post(
            '/demo-login',
            {},
            {
                onFinish: () => setDemoLoading(false),
            },
        );
    };

    return (
        <>
            <Head title={t('landing.meta_title')} />

            <div className="min-h-screen overflow-x-clip bg-background text-foreground">
                <header className="sticky top-0 z-30 border-b border-border/80 bg-background/85 backdrop-blur-md">
                    <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3">
                        <Link
                            href="/"
                            className="flex shrink-0 items-center gap-2 font-semibold tracking-tight"
                        >
                            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
                                <ShieldCheck
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </span>
                            <span className="text-sm tracking-tight sm:text-base">
                                {t('app_name')}
                            </span>
                        </Link>

                        <nav
                            aria-label="Primary"
                            className="hidden items-center gap-7 text-sm text-muted-foreground md:flex"
                        >
                            <a
                                href="#comparison"
                                className="transition-colors duration-150 hover:text-foreground"
                            >
                                {t('landing.nav_comparison')}
                            </a>
                            <a
                                href="#workflow"
                                className="transition-colors duration-150 hover:text-foreground"
                            >
                                {t('landing.nav_workflow')}
                            </a>
                            <a
                                href="#pricing"
                                className="transition-colors duration-150 hover:text-foreground"
                            >
                                {t('landing.nav_pricing')}
                            </a>
                        </nav>

                        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                            <LocaleToggle compact />
                            <ThemeToggle className="size-8 sm:size-10" />
                            {auth.user ? (
                                <Button
                                    asChild
                                    className="min-h-9 cursor-pointer px-2.5 text-xs sm:min-h-11 sm:px-4 sm:text-sm"
                                >
                                    <Link href="/dashboard">
                                        {t('landing.nav_dashboard')}
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button
                                        variant="ghost"
                                        asChild
                                        className="hidden min-h-10 cursor-pointer sm:inline-flex"
                                    >
                                        <Link href="/login">
                                            {t('landing.nav_login')}
                                        </Link>
                                    </Button>
                                    <Button
                                        asChild
                                        className="min-h-9 cursor-pointer px-2.5 text-xs sm:min-h-11 sm:px-4 sm:text-sm"
                                    >
                                        <Link href="/register">
                                            <span className="sm:hidden">
                                                {t('landing.nav_login')}
                                            </span>
                                            <span className="hidden sm:inline">
                                                {t('landing.nav_start_trial')}
                                            </span>
                                        </Link>
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                <main>
                    {/* HERO SECTION — Warm Editorial Ledger + Interactive Live Playground */}
                    <section className="relative border-b border-border/80">
                        <div
                            aria-hidden="true"
                            className="ledger-grid-bg pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,#000_35%,transparent_100%)] opacity-60"
                        />

                        <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:py-22">
                            <div
                                className="animate-enter space-y-6 lg:col-span-6"
                                style={
                                    { '--enter-delay': '0ms' } as CSSProperties
                                }
                            >
                                <div className="flex items-center gap-3">
                                    <span
                                        aria-hidden="true"
                                        className="h-[2px] w-7 rounded-full bg-primary"
                                    />
                                    <span className="font-mono text-[11px] font-medium tracking-[0.09em] text-primary uppercase">
                                        {t('landing.hero_eyebrow')}
                                    </span>
                                </div>

                                <h1 className="font-display text-4xl leading-[1.08] font-medium tracking-[-0.025em] text-foreground sm:text-5xl lg:text-[3.35rem]">
                                    {t('landing.hero_title')}
                                </h1>

                                <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-[17px]">
                                    {t('landing.hero_subtitle')}
                                </p>

                                <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                                    <Button
                                        size="lg"
                                        asChild
                                        className="group min-h-12 cursor-pointer gap-2 px-6 shadow-xs"
                                    >
                                        <Link href="/register">
                                            {t('landing.hero_cta_trial')}
                                            <ArrowRight
                                                className="size-4 transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5"
                                                aria-hidden="true"
                                            />
                                        </Link>
                                    </Button>
                                    <Button
                                        type="button"
                                        size="lg"
                                        variant="outline"
                                        disabled={demoLoading}
                                        onClick={handleInstantDemo}
                                        className="min-h-12 cursor-pointer gap-2 px-5"
                                    >
                                        <Play
                                            className="size-4 fill-primary/20 text-primary"
                                            aria-hidden="true"
                                        />
                                        {t('landing.hero_cta_demo')}
                                    </Button>
                                </div>

                                <p className="text-xs text-muted-foreground">
                                    {t('landing.hero_note')}
                                </p>
                            </div>

                            {/* INTERACTIVE LIVE LEDGER PLAYGROUND — Flattened single surface, real controls */}
                            <div
                                className="animate-enter lg:col-span-6"
                                style={
                                    {
                                        '--enter-delay': '80ms',
                                    } as CSSProperties
                                }
                            >
                                <div className="shadow-raised overflow-hidden rounded-xl border border-border bg-card">
                                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/45 px-5 py-3.5">
                                        <div className="flex items-center gap-2">
                                            <span
                                                aria-hidden="true"
                                                className="animate-ledger-dot size-2 rounded-full bg-primary"
                                            />
                                            <span className="font-mono text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                                                {t('landing.preview_label')}
                                            </span>
                                        </div>
                                        <span className="font-mono text-xs font-medium text-foreground">
                                            PT Kopi Nusantara Ops
                                        </span>
                                    </div>

                                    {/* Interactive Mode Switcher */}
                                    <div
                                        role="tablist"
                                        aria-label={t('landing.preview_label')}
                                        className="grid grid-cols-2 border-b border-border bg-muted/20 p-1.5"
                                    >
                                        <button
                                            type="button"
                                            role="tab"
                                            aria-selected={
                                                playgroundTab === 'budget'
                                            }
                                            onClick={() =>
                                                setPlaygroundTab('budget')
                                            }
                                            className={cn(
                                                'min-h-10 cursor-pointer rounded-lg px-3 text-xs font-medium transition-[transform,background-color,color,box-shadow] duration-[160ms] ease-[var(--ease-out)] active:scale-[0.98]',
                                                playgroundTab === 'budget'
                                                    ? 'bg-card text-foreground shadow-xs'
                                                    : 'text-muted-foreground hover:text-foreground',
                                            )}
                                        >
                                            {t('landing.preview_tab_budget')}
                                        </button>
                                        <button
                                            type="button"
                                            role="tab"
                                            aria-selected={
                                                playgroundTab === 'match'
                                            }
                                            onClick={() =>
                                                setPlaygroundTab('match')
                                            }
                                            className={cn(
                                                'min-h-10 cursor-pointer rounded-lg px-3 text-xs font-medium transition-[transform,background-color,color,box-shadow] duration-[160ms] ease-[var(--ease-out)] active:scale-[0.98]',
                                                playgroundTab === 'match'
                                                    ? 'bg-card text-foreground shadow-xs'
                                                    : 'text-muted-foreground hover:text-foreground',
                                            )}
                                        >
                                            {t('landing.preview_tab_match')}
                                        </button>
                                    </div>

                                    {playgroundTab === 'budget' ? (
                                        <div className="divide-y divide-border">
                                            <div className="space-y-4 p-5">
                                                <div className="flex flex-wrap items-start justify-between gap-2">
                                                    <div>
                                                        <p className="font-mono text-[11px] text-muted-foreground uppercase">
                                                            CKT · Q4 2026
                                                        </p>
                                                        <p className="text-sm font-semibold text-foreground">
                                                            {t(
                                                                'landing.preview_budget_title',
                                                            )}
                                                        </p>
                                                    </div>
                                                    <span
                                                        className={cn(
                                                            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
                                                            budgetState ===
                                                                'over' &&
                                                                'border-destructive/30 bg-destructive/10 text-destructive',
                                                            budgetState ===
                                                                'warn' &&
                                                                'border-amber-600/30 bg-amber-500/12 text-amber-800 dark:text-amber-300',
                                                            budgetState ===
                                                                'safe' &&
                                                                'border-primary/30 bg-primary/10 text-primary',
                                                        )}
                                                    >
                                                        <span
                                                            aria-hidden="true"
                                                            className={cn(
                                                                'size-1.5 rounded-full',
                                                                budgetState ===
                                                                    'over' &&
                                                                    'bg-destructive',
                                                                budgetState ===
                                                                    'warn' &&
                                                                    'bg-amber-500',
                                                                budgetState ===
                                                                    'safe' &&
                                                                    'bg-primary',
                                                            )}
                                                        />
                                                        {budgetState === 'over'
                                                            ? t(
                                                                  'landing.preview_status_over',
                                                              )
                                                            : budgetState ===
                                                                'warn'
                                                              ? t(
                                                                    'landing.preview_status_warn',
                                                                )
                                                              : t(
                                                                    'landing.preview_status_safe',
                                                                )}
                                                    </span>
                                                </div>

                                                {/* Segmented live progress bar */}
                                                <div className="space-y-1.5">
                                                    <div className="flex items-center justify-between text-xs">
                                                        <span className="text-muted-foreground">
                                                            {t('budgets.spent')}{' '}
                                                            +{' '}
                                                            {t(
                                                                'budgets.committed',
                                                            )}
                                                        </span>
                                                        <span
                                                            className={cn(
                                                                'font-mono font-semibold tabular-nums',
                                                                budgetState ===
                                                                    'over'
                                                                    ? 'text-destructive'
                                                                    : budgetState ===
                                                                        'warn'
                                                                      ? 'text-amber-700 dark:text-amber-400'
                                                                      : 'text-primary',
                                                            )}
                                                        >
                                                            {utilizationPct}%
                                                        </span>
                                                    </div>
                                                    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
                                                        <div
                                                            className="h-full bg-primary transition-[width] duration-300 ease-[var(--ease-out)]"
                                                            style={{
                                                                width: `${spentBarPct}%`,
                                                            }}
                                                        />
                                                        <div
                                                            className={cn(
                                                                'h-full transition-[width,background-color] duration-300 ease-[var(--ease-out)]',
                                                                budgetState ===
                                                                    'over'
                                                                    ? 'bg-destructive'
                                                                    : 'bg-amber-500',
                                                            )}
                                                            style={{
                                                                width: `${committedBarPct}%`,
                                                            }}
                                                        />
                                                    </div>
                                                </div>

                                                {/* Crisp ledger figures without inner boxes */}
                                                <div className="grid grid-cols-3 gap-3 pt-1 text-xs tabular-nums">
                                                    <div>
                                                        <p className="text-muted-foreground">
                                                            {t(
                                                                'budgets.allocated',
                                                            )}
                                                        </p>
                                                        <p className="mt-0.5 text-sm font-semibold text-foreground">
                                                            {formatCurrency(
                                                                BASE_ALLOCATED,
                                                                'IDR',
                                                            )}
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <p className="text-muted-foreground">
                                                            {t(
                                                                'budgets.committed',
                                                            )}
                                                        </p>
                                                        <p className="mt-0.5 text-sm font-semibold text-amber-700 dark:text-amber-400">
                                                            {formatCurrency(
                                                                committedTotal,
                                                                'IDR',
                                                            )}
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <p className="text-muted-foreground">
                                                            {t(
                                                                'budgets.available',
                                                            )}
                                                        </p>
                                                        <p
                                                            className={cn(
                                                                'mt-0.5 text-sm font-semibold',
                                                                availableTotal <
                                                                    0
                                                                    ? 'text-destructive'
                                                                    : 'text-primary',
                                                            )}
                                                        >
                                                            {formatCurrency(
                                                                availableTotal,
                                                                'IDR',
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Interactive PR Scenario Simulator Controls */}
                                            <div className="space-y-2.5 bg-muted/30 px-5 py-4">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-xs font-medium text-muted-foreground">
                                                        {t(
                                                            'landing.preview_sim_prompt',
                                                        )}
                                                    </span>
                                                    {simPrAmount > 0 && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setSimPrAmount(
                                                                    0,
                                                                )
                                                            }
                                                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                                                        >
                                                            <RotateCcw
                                                                className="size-3"
                                                                aria-hidden="true"
                                                            />
                                                            {t(
                                                                'landing.preview_sim_reset',
                                                            )}
                                                        </button>
                                                    )}
                                                </div>
                                                <div className="flex flex-wrap gap-2">
                                                    {[
                                                        {
                                                            amount: 12_000_000,
                                                            label: t(
                                                                'landing.preview_sim_safe',
                                                            ),
                                                        },
                                                        {
                                                            amount: 42_000_000,
                                                            label: t(
                                                                'landing.preview_sim_warn',
                                                            ),
                                                        },
                                                        {
                                                            amount: 62_000_000,
                                                            label: t(
                                                                'landing.preview_sim_over',
                                                            ),
                                                        },
                                                    ].map((scenario) => {
                                                        const active =
                                                            simPrAmount ===
                                                            scenario.amount;
                                                        return (
                                                            <button
                                                                key={
                                                                    scenario.amount
                                                                }
                                                                type="button"
                                                                aria-pressed={
                                                                    active
                                                                }
                                                                onClick={() =>
                                                                    setSimPrAmount(
                                                                        active
                                                                            ? 0
                                                                            : scenario.amount,
                                                                    )
                                                                }
                                                                className={cn(
                                                                    'min-h-9 cursor-pointer rounded-lg border px-2.5 text-xs font-medium transition-[transform,background-color,border-color,color] duration-[150ms] ease-[var(--ease-out)] active:scale-[0.97]',
                                                                    active
                                                                        ? 'border-primary bg-primary text-primary-foreground'
                                                                        : 'border-border bg-card text-foreground hover:border-primary/40 hover:bg-accent/50',
                                                                )}
                                                            >
                                                                {scenario.label}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="divide-y divide-border">
                                            <div className="space-y-4 p-5">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <p className="text-sm font-semibold text-foreground">
                                                        {t(
                                                            'landing.preview_match_title',
                                                        )}
                                                    </p>
                                                    <span
                                                        className={cn(
                                                            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
                                                            simGrnResolved
                                                                ? 'border-primary/30 bg-primary/10 text-primary'
                                                                : 'border-destructive/30 bg-destructive/10 text-destructive',
                                                        )}
                                                    >
                                                        {simGrnResolved ? (
                                                            <Unlock
                                                                className="size-3"
                                                                aria-hidden="true"
                                                            />
                                                        ) : (
                                                            <Lock
                                                                className="size-3"
                                                                aria-hidden="true"
                                                            />
                                                        )}
                                                        {simGrnResolved
                                                            ? t(
                                                                  'landing.preview_match_unlocked',
                                                              )
                                                            : t(
                                                                  'landing.preview_match_locked',
                                                              )}
                                                    </span>
                                                </div>

                                                <div className="grid grid-cols-3 divide-x divide-border rounded-lg bg-muted/45 py-3 text-center text-xs tabular-nums">
                                                    <div className="px-2">
                                                        <p className="font-mono text-[11px] text-muted-foreground">
                                                            PO-2026-0001
                                                        </p>
                                                        <p className="mt-1 text-base font-semibold text-foreground">
                                                            100 kg
                                                        </p>
                                                    </div>
                                                    <div className="px-2">
                                                        <p className="font-mono text-[11px] text-muted-foreground">
                                                            GRN-2026-0001
                                                        </p>
                                                        <p
                                                            className={cn(
                                                                'mt-1 text-base font-semibold transition-colors',
                                                                simGrnResolved
                                                                    ? 'text-primary'
                                                                    : 'text-amber-700 dark:text-amber-400',
                                                            )}
                                                        >
                                                            {simGrnResolved
                                                                ? '100 kg'
                                                                : '80 kg'}
                                                        </p>
                                                    </div>
                                                    <div className="px-2">
                                                        <p className="font-mono text-[11px] text-muted-foreground">
                                                            INV-041
                                                        </p>
                                                        <p
                                                            className={cn(
                                                                'mt-1 text-base font-semibold transition-colors',
                                                                simGrnResolved
                                                                    ? 'text-primary'
                                                                    : 'text-destructive',
                                                            )}
                                                        >
                                                            100 kg
                                                        </p>
                                                    </div>
                                                </div>

                                                <div
                                                    className={cn(
                                                        'flex items-start gap-2.5 rounded-lg p-3 text-xs leading-relaxed',
                                                        simGrnResolved
                                                            ? 'bg-primary/10 text-primary'
                                                            : 'bg-destructive/10 text-destructive',
                                                    )}
                                                >
                                                    {simGrnResolved ? (
                                                        <CheckCircle2
                                                            className="mt-0.5 size-4 shrink-0"
                                                            aria-hidden="true"
                                                        />
                                                    ) : (
                                                        <AlertTriangle
                                                            className="mt-0.5 size-4 shrink-0"
                                                            aria-hidden="true"
                                                        />
                                                    )}
                                                    <span>
                                                        {simGrnResolved
                                                            ? t(
                                                                  'landing.preview_match_ok',
                                                              )
                                                            : t(
                                                                  'landing.preview_match_alert',
                                                              )}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between gap-2 bg-muted/30 px-5 py-3.5">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant={
                                                        simGrnResolved
                                                            ? 'outline'
                                                            : 'default'
                                                    }
                                                    onClick={() =>
                                                        setSimGrnResolved(
                                                            (prev) => !prev,
                                                        )
                                                    }
                                                    className="min-h-9 cursor-pointer text-xs"
                                                >
                                                    {simGrnResolved
                                                        ? t(
                                                              'landing.preview_match_toggle_lock',
                                                          )
                                                        : t(
                                                              'landing.preview_match_toggle_resolve',
                                                          )}
                                                </Button>
                                                <span className="font-mono text-[11px] text-muted-foreground">
                                                    Arabica Beans · 2% tol.
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* SECTION 2 — EDITORIAL CONTRAST MATRIX (Not copy-paste side boxes) */}
                    <section
                        id="comparison"
                        className="border-b border-border/80 bg-muted/35 py-18"
                    >
                        <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
                            <div className="max-w-2xl space-y-2.5">
                                <h2 className="font-display text-3xl leading-tight font-medium tracking-[-0.02em] sm:text-4xl">
                                    {t('landing.compare_title')}
                                </h2>
                                <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                                    {t('landing.compare_subtitle')}
                                </p>
                            </div>

                            <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
                                <div className="hidden grid-cols-12 border-b border-border bg-muted/45 text-xs font-medium md:grid">
                                    <div className="col-span-3 px-5 py-3.5 font-mono text-[11px] tracking-[0.06em] text-muted-foreground uppercase">
                                        {t('landing.nav_comparison')}
                                    </div>
                                    <div className="col-span-4 border-l border-border px-5 py-3.5 text-destructive">
                                        {t('landing.old_way_title')}
                                    </div>
                                    <div className="col-span-5 border-l border-border bg-primary/[0.05] px-5 py-3.5 text-primary">
                                        {t('landing.new_way_title')}
                                    </div>
                                </div>

                                <div className="divide-y divide-border">
                                    {[1, 2, 3, 4].map((idx) => (
                                        <div
                                            key={idx}
                                            className="grid grid-cols-1 md:grid-cols-12"
                                        >
                                            <div className="flex items-center px-5 pt-4 pb-1.5 font-mono text-xs font-semibold text-foreground md:col-span-3 md:py-5">
                                                <span className="mr-2 text-muted-foreground">
                                                    0{idx}
                                                </span>
                                                {t(
                                                    `landing.compare_row_${idx}_label`,
                                                )}
                                            </div>
                                            <div className="flex items-start gap-2.5 px-5 py-2 text-sm text-muted-foreground md:col-span-4 md:border-l md:border-border md:py-5">
                                                <X
                                                    className="mt-0.5 size-4 shrink-0 text-destructive/80"
                                                    aria-hidden="true"
                                                />
                                                <span>
                                                    {t(
                                                        `landing.old_way_${idx}`,
                                                    )}
                                                </span>
                                            </div>
                                            <div className="flex items-start gap-2.5 bg-primary/[0.035] px-5 pt-2 pb-4 text-sm text-foreground md:col-span-5 md:border-l md:border-border md:py-5">
                                                <Check
                                                    className="mt-0.5 size-4 shrink-0 text-primary"
                                                    aria-hidden="true"
                                                />
                                                <span>
                                                    {t(
                                                        `landing.new_way_${idx}`,
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* SECTION 3 — EDITORIAL NUMBERED PROCESS LEDGER (No identical icon-in-box cards) */}
                    <section
                        id="workflow"
                        className="border-b border-border/80 py-18"
                    >
                        <div className="mx-auto max-w-6xl space-y-12 px-4 sm:px-6">
                            <div className="max-w-2xl">
                                <h2 className="font-display text-3xl leading-tight font-medium tracking-[-0.02em] sm:text-4xl">
                                    {t('landing.steps_title')}
                                </h2>
                            </div>

                            <ol className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7">
                                {[1, 2, 3, 4].map((idx) => (
                                    <li
                                        key={idx}
                                        className="relative flex flex-col gap-3 border-t-2 border-border pt-6 transition-colors duration-200 hover:border-primary"
                                    >
                                        <span className="font-display text-4xl leading-none font-medium text-primary/85 tabular-nums">
                                            0{idx}
                                        </span>
                                        <h3 className="text-base font-semibold tracking-tight text-foreground">
                                            {t(`landing.step_${idx}_title`)}
                                        </h3>
                                        <p className="text-sm leading-relaxed text-muted-foreground">
                                            {t(`landing.step_${idx}_desc`)}
                                        </p>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </section>

                    {/* SECTION 4 — ASYMMETRIC PRICING WITH TACTILE CURRENCY TOGGLE */}
                    <section
                        id="pricing"
                        className="border-b border-border/80 bg-muted/35 py-18"
                    >
                        <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
                            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                                <div className="max-w-2xl space-y-2.5">
                                    <h2 className="font-display text-3xl leading-tight font-medium tracking-[-0.02em] sm:text-4xl">
                                        {t('landing.pricing_title')}
                                    </h2>
                                    <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                                        {t('landing.pricing_subtitle')}
                                    </p>
                                </div>

                                <div
                                    role="group"
                                    aria-label={t('billing.choose_currency')}
                                    className="inline-flex self-start rounded-xl border border-border bg-card p-1 shadow-xs sm:self-auto"
                                >
                                    <button
                                        type="button"
                                        aria-pressed={currency === 'IDR'}
                                        onClick={() => setCurrency('IDR')}
                                        className={cn(
                                            'min-h-9 cursor-pointer rounded-lg px-3.5 text-xs font-medium transition-[transform,background-color,color] duration-[160ms] ease-[var(--ease-out)] active:scale-[0.97]',
                                            currency === 'IDR'
                                                ? 'bg-primary text-primary-foreground shadow-xs'
                                                : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        IDR · Midtrans
                                    </button>
                                    <button
                                        type="button"
                                        aria-pressed={currency === 'USD'}
                                        onClick={() => setCurrency('USD')}
                                        className={cn(
                                            'min-h-9 cursor-pointer rounded-lg px-3.5 text-xs font-medium transition-[transform,background-color,color] duration-[160ms] ease-[var(--ease-out)] active:scale-[0.97]',
                                            currency === 'USD'
                                                ? 'bg-primary text-primary-foreground shadow-xs'
                                                : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        USD · Lemon Squeezy
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3">
                                {plans.map((plan) => {
                                    const price =
                                        currency === 'IDR'
                                            ? plan.price_idr
                                            : plan.price_usd;
                                    const isGrowth = plan.code === 'growth';

                                    return (
                                        <div
                                            key={plan.code}
                                            className={cn(
                                                'card-interactive flex flex-col justify-between space-y-6 rounded-xl border bg-card p-6',
                                                isGrowth
                                                    ? 'shadow-raised border-t-[3px] border-primary/45 border-t-primary'
                                                    : 'border-border shadow-card',
                                            )}
                                        >
                                            <div className="space-y-4">
                                                <div>
                                                    <h3 className="text-lg font-semibold tracking-tight text-foreground">
                                                        {plan.name}
                                                    </h3>
                                                    {isGrowth && (
                                                        <p className="mt-0.5 font-mono text-[11px] font-medium text-primary">
                                                            {t(
                                                                'landing.plan_recommended_note',
                                                            )}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="flex items-baseline gap-1.5">
                                                    <span className="font-display text-4xl font-medium tracking-tight text-foreground tabular-nums">
                                                        {formatCurrency(
                                                            price,
                                                            currency,
                                                        )}
                                                    </span>
                                                    <span className="text-xs text-muted-foreground">
                                                        {t('billing.per_month')}
                                                    </span>
                                                </div>

                                                <p className="text-sm leading-relaxed text-muted-foreground">
                                                    {t(
                                                        `landing.plan_${plan.code}_note`,
                                                    )}
                                                </p>

                                                <ul className="space-y-2.5 border-t border-border pt-4 text-sm">
                                                    <li className="flex items-center gap-2.5">
                                                        <Check
                                                            className="size-4 shrink-0 text-primary"
                                                            aria-hidden="true"
                                                        />
                                                        <span className="tabular-nums">
                                                            {t(
                                                                'landing.feature_users',
                                                            ).replace(
                                                                ':count',
                                                                String(
                                                                    plan.max_users,
                                                                ),
                                                            )}
                                                        </span>
                                                    </li>
                                                    <li className="flex items-center gap-2.5">
                                                        <Check
                                                            className="size-4 shrink-0 text-primary"
                                                            aria-hidden="true"
                                                        />
                                                        <span className="tabular-nums">
                                                            {plan.max_depts >=
                                                            9000
                                                                ? t(
                                                                      'landing.feature_depts_unlimited',
                                                                  )
                                                                : t(
                                                                      'landing.feature_depts',
                                                                  ).replace(
                                                                      ':count',
                                                                      String(
                                                                          plan.max_depts,
                                                                      ),
                                                                  )}
                                                        </span>
                                                    </li>
                                                    <li className="flex items-center gap-2.5">
                                                        <Check
                                                            className="size-4 shrink-0 text-primary"
                                                            aria-hidden="true"
                                                        />
                                                        <span className="tabular-nums">
                                                            {t(
                                                                'landing.feature_pos',
                                                            ).replace(
                                                                ':count',
                                                                String(
                                                                    plan.max_pos,
                                                                ),
                                                            )}
                                                        </span>
                                                    </li>
                                                </ul>
                                            </div>

                                            <Button
                                                variant={
                                                    isGrowth
                                                        ? 'default'
                                                        : 'outline'
                                                }
                                                asChild
                                                className="min-h-11 w-full cursor-pointer"
                                            >
                                                <Link href="/register">
                                                    {t(
                                                        'landing.hero_cta_trial',
                                                    )}
                                                </Link>
                                            </Button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </section>
                </main>

                <footer className="py-10">
                    <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6">
                        <div className="flex items-center gap-2.5">
                            <FileSpreadsheet
                                className="size-4 text-primary"
                                aria-hidden="true"
                            />
                            <span>{t('landing.footer_note')}</span>
                        </div>
                        <span className="font-mono">
                            {t('landing.footer_contact')}
                        </span>
                    </div>
                </footer>
            </div>
        </>
    );
}
