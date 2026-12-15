import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    Check,
    FileCheck2,
    FileSpreadsheet,
    Play,
    ReceiptText,
    ShieldCheck,
    Wallet,
    X,
} from 'lucide-react';
import { useState } from 'react';
import { LocaleToggle } from '@/components/pengadaan/locale-toggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/use-translation';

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

export default function Welcome({ plans }: WelcomeProps) {
    const { auth, locale } = usePage().props;
    const { t, formatCurrency } = useTranslation();

    const [currency, setCurrency] = useState<'IDR' | 'USD'>(
        locale === 'en' ? 'USD' : 'IDR',
    );
    const [demoLoading, setDemoLoading] = useState(false);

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
                <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-xs">
                    <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:px-6">
                        <Link
                            href="/"
                            className="flex shrink-0 items-center gap-2 font-semibold tracking-tight"
                        >
                            <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                                <ShieldCheck
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            </span>
                            <span className="text-sm sm:text-base">
                                {t('app_name')}
                            </span>
                        </Link>

                        <nav
                            aria-label="Primary"
                            className="hidden items-center gap-6 text-sm text-muted-foreground md:flex"
                        >
                            <a
                                href="#comparison"
                                className="transition-colors hover:text-foreground"
                            >
                                {t('landing.nav_comparison')}
                            </a>
                            <a
                                href="#workflow"
                                className="transition-colors hover:text-foreground"
                            >
                                {t('landing.nav_workflow')}
                            </a>
                            <a
                                href="#pricing"
                                className="transition-colors hover:text-foreground"
                            >
                                {t('landing.nav_pricing')}
                            </a>
                        </nav>

                        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                            <LocaleToggle compact />
                            {auth.user ? (
                                <Button
                                    asChild
                                    className="min-h-11 cursor-pointer px-3 text-xs sm:px-4 sm:text-sm"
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
                                        className="hidden min-h-11 cursor-pointer sm:inline-flex"
                                    >
                                        <Link href="/login">
                                            {t('landing.nav_login')}
                                        </Link>
                                    </Button>
                                    <Button
                                        asChild
                                        className="min-h-11 cursor-pointer px-3 text-xs sm:px-4 sm:text-sm"
                                    >
                                        <Link href="/register">
                                            {t('landing.nav_start_trial')}
                                        </Link>
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                <main>
                    <section className="border-b border-border">
                        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
                            <div className="space-y-6 lg:col-span-6">
                                <Badge
                                    variant="outline"
                                    className="rounded-md px-3 py-1 text-xs font-medium"
                                >
                                    {t('landing.hero_eyebrow')}
                                </Badge>

                                <h1 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl lg:text-5xl">
                                    {t('landing.hero_title')}
                                </h1>

                                <p className="text-base leading-relaxed text-muted-foreground">
                                    {t('landing.hero_subtitle')}
                                </p>

                                <div className="flex flex-col gap-3 sm:flex-row">
                                    <Button
                                        size="lg"
                                        asChild
                                        className="min-h-12 cursor-pointer gap-2"
                                    >
                                        <Link href="/register">
                                            {t('landing.hero_cta_trial')}
                                            <ArrowRight
                                                className="size-4"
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
                                        className="min-h-12 cursor-pointer gap-2"
                                    >
                                        <Play
                                            className="size-4 text-primary"
                                            aria-hidden="true"
                                        />
                                        {t('landing.hero_cta_demo')}
                                    </Button>
                                </div>

                                <p className="text-xs text-muted-foreground">
                                    {t('landing.hero_note')}
                                </p>
                            </div>

                            <div className="lg:col-span-6">
                                <div className="space-y-4 rounded-lg border border-border bg-card p-5">
                                    <div className="flex items-center justify-between border-b border-border pb-3">
                                        <span className="font-mono text-xs font-medium text-muted-foreground uppercase">
                                            {t('landing.preview_label')}
                                        </span>
                                        <Badge variant="secondary">
                                            PT Kopi Nusantara Ops
                                        </Badge>
                                    </div>

                                    <div className="space-y-2 rounded-md border border-border bg-muted/30 p-4">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-medium">
                                                {t(
                                                    'landing.preview_budget_title',
                                                )}{' '}
                                                (CKT)
                                            </span>
                                            <span className="font-semibold tabular-nums">
                                                33.3%
                                            </span>
                                        </div>
                                        <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                                            <div className="h-full w-1/3 bg-primary" />
                                        </div>
                                        <div className="grid grid-cols-3 gap-2 pt-1 text-xs tabular-nums">
                                            <div>
                                                <p className="text-muted-foreground">
                                                    {t('budgets.allocated')}
                                                </p>
                                                <p className="font-semibold">
                                                    Rp 85.000.000
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-muted-foreground">
                                                    {t('budgets.committed')}
                                                </p>
                                                <p className="font-semibold">
                                                    Rp 28.305.000
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-muted-foreground">
                                                    {t('budgets.available')}
                                                </p>
                                                <p className="font-semibold text-primary">
                                                    Rp 56.695.000
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-2 rounded-md border border-border p-4">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-semibold">
                                                {t(
                                                    'landing.preview_match_title',
                                                )}
                                            </span>
                                            <Badge variant="destructive">
                                                {t('status.variance_detected')}
                                            </Badge>
                                        </div>
                                        <div className="grid grid-cols-3 gap-2 rounded-md bg-muted/40 p-2.5 text-xs tabular-nums">
                                            <div>
                                                <p className="text-muted-foreground">
                                                    PO-2026-0001
                                                </p>
                                                <p className="font-semibold">
                                                    100 kg
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-muted-foreground">
                                                    GRN-2026-0001
                                                </p>
                                                <p className="font-semibold">
                                                    80 kg
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-muted-foreground">
                                                    INV-041
                                                </p>
                                                <p className="font-semibold text-destructive">
                                                    100 kg
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
                                            <AlertTriangle
                                                className="mt-0.5 size-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                {t(
                                                    'landing.preview_match_alert',
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    <section
                        id="comparison"
                        className="border-b border-border bg-muted/20 py-16"
                    >
                        <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
                            <div className="max-w-2xl space-y-2">
                                <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                                    {t('landing.compare_title')}
                                </h2>
                                <p className="text-sm text-muted-foreground sm:text-base">
                                    {t('landing.compare_subtitle')}
                                </p>
                            </div>

                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                <div className="space-y-4 rounded-lg border border-border bg-card p-6">
                                    <h3 className="text-base font-semibold text-destructive">
                                        {t('landing.old_way_title')}
                                    </h3>
                                    <ul className="space-y-3 text-sm text-muted-foreground">
                                        {[1, 2, 3, 4].map((idx) => (
                                            <li
                                                key={idx}
                                                className="flex items-start gap-2.5"
                                            >
                                                <X
                                                    className="mt-0.5 size-4 shrink-0 text-destructive"
                                                    aria-hidden="true"
                                                />
                                                <span>
                                                    {t(
                                                        `landing.old_way_${idx}`,
                                                    )}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="space-y-4 rounded-lg border border-primary/50 bg-card p-6">
                                    <h3 className="text-base font-semibold text-primary">
                                        {t('landing.new_way_title')}
                                    </h3>
                                    <ul className="space-y-3 text-sm">
                                        {[1, 2, 3, 4].map((idx) => (
                                            <li
                                                key={idx}
                                                className="flex items-start gap-2.5"
                                            >
                                                <Check
                                                    className="mt-0.5 size-4 shrink-0 text-primary"
                                                    aria-hidden="true"
                                                />
                                                <span>
                                                    {t(
                                                        `landing.new_way_${idx}`,
                                                    )}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </section>

                    <section
                        id="workflow"
                        className="border-b border-border py-16"
                    >
                        <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
                            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                                {t('landing.steps_title')}
                            </h2>

                            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                                {[
                                    { idx: 1, icon: Wallet },
                                    { idx: 2, icon: ShieldCheck },
                                    { idx: 3, icon: ReceiptText },
                                    { idx: 4, icon: FileCheck2 },
                                ].map(({ idx, icon: Icon }) => (
                                    <div
                                        key={idx}
                                        className="space-y-3 rounded-lg border border-border bg-card p-5"
                                    >
                                        <div className="flex size-9 items-center justify-center rounded-md border border-border bg-muted/40 text-primary">
                                            <Icon
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        </div>
                                        <h3 className="text-sm font-semibold">
                                            {t(`landing.step_${idx}_title`)}
                                        </h3>
                                        <p className="text-sm leading-relaxed text-muted-foreground">
                                            {t(`landing.step_${idx}_desc`)}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section
                        id="pricing"
                        className="border-b border-border bg-muted/20 py-16"
                    >
                        <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
                            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                                <div className="max-w-2xl space-y-2">
                                    <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                                        {t('landing.pricing_title')}
                                    </h2>
                                    <p className="text-sm text-muted-foreground sm:text-base">
                                        {t('landing.pricing_subtitle')}
                                    </p>
                                </div>

                                <div
                                    role="group"
                                    aria-label={t('billing.choose_currency')}
                                    className="inline-flex rounded-md border border-border bg-card p-1"
                                >
                                    <button
                                        type="button"
                                        onClick={() => setCurrency('IDR')}
                                        className={`min-h-9 cursor-pointer rounded-sm px-3 text-xs font-medium transition-colors ${
                                            currency === 'IDR'
                                                ? 'bg-primary text-primary-foreground'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        IDR (Midtrans)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setCurrency('USD')}
                                        className={`min-h-9 cursor-pointer rounded-sm px-3 text-xs font-medium transition-colors ${
                                            currency === 'USD'
                                                ? 'bg-primary text-primary-foreground'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        USD (Lemon Squeezy)
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                                {plans.map((plan) => {
                                    const price =
                                        currency === 'IDR'
                                            ? plan.price_idr
                                            : plan.price_usd;
                                    const isGrowth = plan.code === 'growth';

                                    return (
                                        <div
                                            key={plan.code}
                                            className={`flex flex-col justify-between space-y-6 rounded-lg border bg-card p-6 ${
                                                isGrowth
                                                    ? 'border-primary'
                                                    : 'border-border'
                                            }`}
                                        >
                                            <div className="space-y-4">
                                                <div className="flex items-center justify-between">
                                                    <h3 className="text-lg font-semibold">
                                                        {plan.name}
                                                    </h3>
                                                    {isGrowth && (
                                                        <Badge variant="default">
                                                            14-Day Trial
                                                        </Badge>
                                                    )}
                                                </div>
                                                <div>
                                                    <span className="text-3xl font-bold tracking-tight tabular-nums">
                                                        {formatCurrency(
                                                            price,
                                                            currency,
                                                        )}
                                                    </span>
                                                    <span className="ml-1 text-xs text-muted-foreground">
                                                        {t('billing.per_month')}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-muted-foreground">
                                                    {t(
                                                        `landing.plan_${plan.code}_note`,
                                                    )}
                                                </p>
                                                <ul className="space-y-2.5 border-t border-border pt-4 text-sm">
                                                    <li className="flex items-center gap-2">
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
                                                    <li className="flex items-center gap-2">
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
                                                    <li className="flex items-center gap-2">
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

                <footer className="py-8">
                    <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6">
                        <div className="flex items-center gap-2">
                            <FileSpreadsheet
                                className="size-4 text-primary"
                                aria-hidden="true"
                            />
                            <span>{t('landing.footer_note')}</span>
                        </div>
                        <span>{t('landing.footer_contact')}</span>
                    </div>
                </footer>
            </div>
        </>
    );
}
