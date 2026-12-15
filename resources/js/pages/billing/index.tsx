import { Head, router } from '@inertiajs/react';
import { Check, CreditCard, Lock, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/pengadaan/empty-state';
import { PageHeader } from '@/components/pengadaan/page-header';
import { RadioCardGroup } from '@/components/pengadaan/radio-card-group';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';

type PlanItem = {
    code: 'starter' | 'growth' | 'scale';
    name: string;
    max_users: number;
    max_depts: number;
    max_pos: number;
    price_idr: number;
    price_usd: number;
};

type BillingHistoryItem = {
    id: number;
    plan_name: string;
    gateway: string;
    gw_sub_id: string | null;
    currency: string;
    status: string;
    start_at: string | null;
    end_at: string | null;
};

type BillingIndexProps = {
    summary: {
        plan_code: string;
        plan_name: string;
        status: 'active' | 'trialing' | 'expired';
        is_read_only: boolean;
        trial_days_left: number;
        ends_at: string | null;
        currency: string;
        gateway: string;
        usage: {
            users: number;
            max_users: number;
            departments: number;
            max_depts: number;
            monthly_pos: number;
            max_pos: number;
        };
    };
    plans: PlanItem[];
    history: BillingHistoryItem[];
    canManageBilling: boolean;
    gateways: {
        midtrans_live: boolean;
        lemonsqueezy_live: boolean;
    };
};

function QuotaMeter({
    label,
    used,
    limit,
    unlimitedLabel,
}: {
    label: string;
    used: number;
    limit: number;
    unlimitedLabel: string;
}) {
    const isUnlimited = limit >= 9000;
    const pct = isUnlimited
        ? Math.min(100, Math.round((used / 100) * 10))
        : limit > 0
          ? Math.min(100, Math.round((used / limit) * 100))
          : 0;
    const barColor =
        !isUnlimited && pct >= 100
            ? 'bg-destructive'
            : !isUnlimited && pct >= 80
              ? 'bg-amber-500'
              : 'bg-primary';

    return (
        <div className="space-y-2 rounded-lg border border-border bg-muted/45 p-4">
            <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-muted-foreground">
                    {label}
                </span>
                <span className="font-mono font-semibold tabular-nums">
                    {used} / {isUnlimited ? unlimitedLabel : limit}
                </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-border/80">
                <div
                    className={`h-full rounded-full transition-[width] duration-300 ease-[var(--ease-out)] ${barColor}`}
                    style={{ width: `${pct}%` }}
                />
            </div>
        </div>
    );
}

export default function BillingIndex({
    summary,
    plans,
    history,
    canManageBilling,
    gateways,
}: BillingIndexProps) {
    const { t, formatCurrency } = useTranslation();

    const [currency, setCurrency] = useState<'IDR' | 'USD'>(
        summary.currency === 'USD' ? 'USD' : 'IDR',
    );
    const [processingPlan, setProcessingPlan] = useState<string | null>(null);

    const activeGateway = currency === 'IDR' ? 'midtrans' : 'lemonsqueezy';
    const isLiveGateway =
        currency === 'IDR'
            ? gateways.midtrans_live
            : gateways.lemonsqueezy_live;

    const handleSelectPlan = (planCode: 'starter' | 'growth' | 'scale') => {
        if (!canManageBilling || processingPlan !== null) {
            return;
        }
        setProcessingPlan(planCode);
        router.post(
            '/billing/checkout',
            {
                plan_code: planCode,
                gateway: activeGateway,
                currency,
            },
            {
                preserveScroll: true,
                onFinish: () => setProcessingPlan(null),
            },
        );
    };

    const statusLabel =
        summary.status === 'active'
            ? t('billing.status_active')
            : summary.status === 'expired'
              ? t('billing.status_expired')
              : t('billing.status_trialing');

    const statusVariant =
        summary.status === 'active'
            ? 'default'
            : summary.status === 'expired'
              ? 'destructive'
              : 'secondary';

    return (
        <>
            <Head title={t('billing.title')} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={t('billing.title')}
                    subtitle={t('billing.subtitle')}
                />

                <Card>
                    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <CreditCard
                                    className="size-4 text-primary"
                                    aria-hidden="true"
                                />
                                {t('billing.current_plan')}: {summary.plan_name}
                            </CardTitle>
                            <CardDescription className="tabular-nums">
                                {summary.ends_at
                                    ? `${summary.ends_at.slice(0, 10)}`
                                    : '-'}
                                {summary.status === 'trialing' &&
                                summary.trial_days_left > 0
                                    ? ` · ${summary.trial_days_left} ${t('dashboard.trial_days_left')}`
                                    : ''}
                            </CardDescription>
                        </div>
                        <Badge variant={statusVariant}>{statusLabel}</Badge>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-xs font-medium text-muted-foreground uppercase">
                            {t('billing.usage_heading')}
                        </p>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            <QuotaMeter
                                label={t('billing.usage_users')}
                                used={summary.usage.users}
                                limit={summary.usage.max_users}
                                unlimitedLabel={t('billing.unlimited')}
                            />
                            <QuotaMeter
                                label={t('billing.usage_depts')}
                                used={summary.usage.departments}
                                limit={summary.usage.max_depts}
                                unlimitedLabel={t('billing.unlimited')}
                            />
                            <QuotaMeter
                                label={t('billing.usage_pos')}
                                used={summary.usage.monthly_pos}
                                limit={summary.usage.max_pos}
                                unlimitedLabel={t('billing.unlimited')}
                            />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            {t('billing.choose_currency')}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <RadioCardGroup
                            legend={t('billing.choose_currency')}
                            name="billing-currency"
                            value={currency}
                            onChange={setCurrency}
                            options={[
                                {
                                    value: 'IDR',
                                    label: t('billing.currency_idr'),
                                },
                                {
                                    value: 'USD',
                                    label: t('billing.currency_usd'),
                                },
                            ]}
                        />

                        {!isLiveGateway && (
                            <div className="flex items-start gap-2 rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                                <ShieldCheck
                                    className="mt-0.5 size-4 shrink-0 text-primary"
                                    aria-hidden="true"
                                />
                                <span>{t('billing.sandbox_notice')}</span>
                            </div>
                        )}

                        {!canManageBilling && (
                            <div className="flex items-start gap-2 rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                                <Lock
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{t('billing.owner_only_note')}</span>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {plans.map((plan) => {
                        const isCurrentActive =
                            summary.status === 'active' &&
                            summary.plan_code === plan.code;
                        const price =
                            currency === 'IDR'
                                ? plan.price_idr
                                : plan.price_usd;
                        const isGrowth = plan.code === 'growth';

                        return (
                            <Card
                                key={plan.code}
                                className={
                                    isGrowth
                                        ? 'card-interactive shadow-raised flex flex-col border-t-[3px] border-primary/45 border-t-primary'
                                        : 'card-interactive flex flex-col'
                                }
                            >
                                <CardHeader>
                                    <div className="flex items-center justify-between gap-2">
                                        <CardTitle className="text-lg">
                                            {plan.name}
                                        </CardTitle>
                                        {isCurrentActive && (
                                            <Badge variant="default">
                                                {t('billing.current_badge')}
                                            </Badge>
                                        )}
                                    </div>
                                    <div className="pt-2">
                                        <span className="font-display text-4xl font-medium tracking-tight tabular-nums">
                                            {formatCurrency(price, currency)}
                                        </span>
                                        <span className="ml-1 text-xs text-muted-foreground">
                                            {t('billing.per_month')}
                                        </span>
                                    </div>
                                    <CardDescription className="pt-1">
                                        {t(`landing.plan_${plan.code}_note`)}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="flex flex-1 flex-col justify-between gap-6">
                                    <ul className="space-y-2.5 text-sm">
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
                                                    String(plan.max_users),
                                                )}
                                            </span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check
                                                className="size-4 shrink-0 text-primary"
                                                aria-hidden="true"
                                            />
                                            <span className="tabular-nums">
                                                {plan.max_depts >= 9000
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
                                                    String(plan.max_pos),
                                                )}
                                            </span>
                                        </li>
                                    </ul>

                                    <Button
                                        type="button"
                                        variant={
                                            isGrowth ? 'default' : 'outline'
                                        }
                                        disabled={
                                            !canManageBilling ||
                                            isCurrentActive ||
                                            processingPlan !== null
                                        }
                                        onClick={() =>
                                            handleSelectPlan(plan.code)
                                        }
                                        className="min-h-11 w-full cursor-pointer"
                                    >
                                        {isCurrentActive
                                            ? t('billing.current_badge')
                                            : t('billing.select_plan')}
                                    </Button>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            {t('billing.history_heading')}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {history.length === 0 ? (
                            <EmptyState message={t('billing.history_empty')} />
                        ) : (
                            <div className="overflow-x-auto rounded-md border border-border">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground uppercase">
                                        <tr>
                                            <th className="px-3 py-2.5 font-medium">
                                                Plan
                                            </th>
                                            <th className="px-3 py-2.5 font-medium">
                                                Gateway
                                            </th>
                                            <th className="px-3 py-2.5 font-medium">
                                                Ref
                                            </th>
                                            <th className="px-3 py-2.5 font-medium">
                                                Status
                                            </th>
                                            <th className="px-3 py-2.5 font-medium">
                                                Period
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {history.map((sub) => (
                                            <tr key={sub.id}>
                                                <td className="px-3 py-2.5 font-medium">
                                                    {sub.plan_name} (
                                                    {sub.currency})
                                                </td>
                                                <td className="px-3 py-2.5 text-xs uppercase">
                                                    {sub.gateway}
                                                </td>
                                                <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">
                                                    {sub.gw_sub_id ?? '-'}
                                                </td>
                                                <td className="px-3 py-2.5">
                                                    <Badge
                                                        variant={
                                                            sub.status ===
                                                            'active'
                                                                ? 'default'
                                                                : 'outline'
                                                        }
                                                    >
                                                        {sub.status}
                                                    </Badge>
                                                </td>
                                                <td className="px-3 py-2.5 text-xs text-muted-foreground tabular-nums">
                                                    {sub.start_at ?? '-'} to{' '}
                                                    {sub.end_at ?? '-'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

BillingIndex.layout = {
    breadcrumbs: [{ title: 'Plans & Billing', href: '/billing' }],
};
