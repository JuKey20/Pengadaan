import { Deferred, Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    ClipboardList,
    Clock,
    FileSpreadsheet,
    FileText,
    Plus,
    ShieldCheck,
    Wallet,
} from 'lucide-react';
import { lazy, Suspense } from 'react';
import { BudgetProgressBar } from '@/components/pengadaan/budget-progress-bar';
import type {
    MonthlySpendPoint,
    TopVendorPoint,
} from '@/components/pengadaan/dashboard-analytics-charts';
import { EmptyState } from '@/components/pengadaan/empty-state';
import { StatusBadge } from '@/components/pengadaan/status-badge';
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

const DashboardAnalyticsCharts = lazy(
    () => import('@/components/pengadaan/dashboard-analytics-charts'),
);

type DashboardMetrics = {
    total_active_budget: number;
    budget_committed: number;
    budget_spent: number;
    budget_available: number;
    pending_my_approvals: number;
    open_purchase_orders_count: number;
    open_purchase_orders_value: number;
    flagged_variances_count: number;
    unpaid_matched_invoices_count: number;
    departments_count: number;
    vendors_count: number;
};

type DepartmentUtilizationPoint = {
    dept_code: string;
    dept_name: string;
    allocated: number;
    committed: number;
    spent: number;
    available: number;
    utilization_percent: number;
};

type DeferredAnalytics = {
    monthly_spend: MonthlySpendPoint[];
    department_utilization: DepartmentUtilizationPoint[];
    top_vendors: TopVendorPoint[];
    match_breakdown: {
        matched: number;
        override_approved: number;
        variance_detected: number;
        pending: number;
    };
    payment_breakdown: {
        unpaid: number;
        scheduled: number;
        paid: number;
    };
};

type RecentRequestItem = {
    ulid: string;
    pr_number: string;
    title: string;
    purchase_type: 'goods' | 'service';
    department: string | null;
    requester: string | null;
    currency: string;
    total_amount: number;
    status: string;
    over_budget_flagged: boolean;
    created_at: string | null;
};

type RecentAuditItem = {
    id: number;
    actor_label: string;
    event: string;
    created_at: string | null;
};

type DashboardProps = {
    metrics: DashboardMetrics;
    analytics?: DeferredAnalytics;
    recentRequests: RecentRequestItem[];
    recentAuditLogs: RecentAuditItem[];
    canViewAuditLogs: boolean;
    canExportAccounting: boolean;
};

function AnalyticsSkeleton({ label }: { label: string }) {
    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
                <CardContent className="flex h-80 items-center justify-center text-sm text-muted-foreground">
                    {label}
                </CardContent>
            </Card>
            <Card className="lg:col-span-5">
                <CardContent className="flex h-80 items-center justify-center text-sm text-muted-foreground">
                    {label}
                </CardContent>
            </Card>
        </div>
    );
}

export default function Dashboard({
    metrics,
    analytics,
    recentRequests,
    recentAuditLogs,
    canViewAuditLogs,
    canExportAccounting,
}: DashboardProps) {
    const { tenant } = usePage().props;
    const { t, formatCurrency } = useTranslation();

    const currency = tenant?.default_currency ?? 'IDR';

    return (
        <>
            <Head title={t('dashboard.title')} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-2xl font-semibold tracking-tight">
                                {t('dashboard.title')}
                            </h1>
                            {tenant && tenant.trial_days_left > 0 && (
                                <Badge
                                    variant="secondary"
                                    className="font-normal"
                                >
                                    {t('dashboard.trial_badge')} ·{' '}
                                    {tenant.trial_days_left}{' '}
                                    {t('dashboard.trial_days_left')}
                                </Badge>
                            )}
                            {tenant?.role && (
                                <Badge variant="outline" className="capitalize">
                                    {t(`roles.${tenant.role}`, tenant.role)}
                                </Badge>
                            )}
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {t('dashboard.subtitle')}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {canExportAccounting && (
                            <Button
                                variant="outline"
                                asChild
                                className="min-h-11 cursor-pointer gap-1.5"
                            >
                                <Link href="/reports/export">
                                    <FileSpreadsheet
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    {t('dashboard.quick_export')}
                                </Link>
                            </Button>
                        )}
                        <Button
                            asChild
                            className="min-h-11 cursor-pointer gap-1.5"
                        >
                            <Link href="/purchase-requests/create">
                                <Plus className="size-4" aria-hidden="true" />
                                {t('pr.create')}
                            </Link>
                        </Button>
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Link href="/budgets" className="block">
                        <Card className="h-full transition-colors hover:border-primary/40">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">
                                    {t('dashboard.total_budget')}
                                </CardTitle>
                                <Wallet
                                    className="size-4 text-muted-foreground"
                                    aria-hidden="true"
                                />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold tabular-nums">
                                    {formatCurrency(
                                        metrics.total_active_budget,
                                        currency,
                                    )}
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                                    {t('dashboard.budget_available')}:{' '}
                                    <span className="font-medium text-foreground">
                                        {formatCurrency(
                                            metrics.budget_available,
                                            currency,
                                        )}
                                    </span>
                                </p>
                            </CardContent>
                        </Card>
                    </Link>

                    <Link href="/approvals" className="block">
                        <Card className="h-full transition-colors hover:border-primary/40">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">
                                    {t('dashboard.pending_approvals')}
                                </CardTitle>
                                <Clock
                                    className="size-4 text-muted-foreground"
                                    aria-hidden="true"
                                />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold tabular-nums">
                                    {metrics.pending_my_approvals}
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {t('nav.approvals')}
                                </p>
                            </CardContent>
                        </Card>
                    </Link>

                    <Link href="/purchase-orders" className="block">
                        <Card className="h-full transition-colors hover:border-primary/40">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">
                                    {t('dashboard.open_purchase_orders')}
                                </CardTitle>
                                <FileText
                                    className="size-4 text-muted-foreground"
                                    aria-hidden="true"
                                />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold tabular-nums">
                                    {metrics.open_purchase_orders_count}
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                                    {formatCurrency(
                                        metrics.open_purchase_orders_value,
                                        currency,
                                    )}
                                </p>
                            </CardContent>
                        </Card>
                    </Link>

                    <Link
                        href="/invoices?match_stat=variance_detected"
                        className="block"
                    >
                        <Card className="h-full transition-colors hover:border-primary/40">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">
                                    {t('dashboard.flagged_variances')}
                                </CardTitle>
                                {metrics.flagged_variances_count > 0 ? (
                                    <AlertTriangle
                                        className="size-4 text-destructive"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <CheckCircle2
                                        className="size-4 text-primary"
                                        aria-hidden="true"
                                    />
                                )}
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold tabular-nums">
                                    {metrics.flagged_variances_count}
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                                    {t('dashboard.unpaid_ready')}:{' '}
                                    <strong>
                                        {metrics.unpaid_matched_invoices_count}
                                    </strong>
                                </p>
                            </CardContent>
                        </Card>
                    </Link>
                </div>

                <Deferred
                    data="analytics"
                    fallback={
                        <AnalyticsSkeleton
                            label={t('dashboard.loading_analytics')}
                        />
                    }
                >
                    {analytics && (
                        <div className="space-y-6">
                            <Suspense
                                fallback={
                                    <AnalyticsSkeleton
                                        label={t('dashboard.loading_analytics')}
                                    />
                                }
                            >
                                <DashboardAnalyticsCharts
                                    monthlySpend={analytics.monthly_spend}
                                    topVendors={analytics.top_vendors}
                                    currency={currency}
                                />
                            </Suspense>

                            {analytics.department_utilization.length > 0 && (
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-base">
                                            {t(
                                                'dashboard.dept_utilization_title',
                                            )}
                                        </CardTitle>
                                        <CardDescription>
                                            {t(
                                                'dashboard.dept_utilization_desc',
                                            )}
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                                        {analytics.department_utilization.map(
                                            (dept) => (
                                                <BudgetProgressBar
                                                    key={dept.dept_code}
                                                    label={`${dept.dept_code} · ${dept.dept_name}`}
                                                    allocated={dept.allocated}
                                                    available={dept.available}
                                                    utilizationPercent={
                                                        dept.utilization_percent
                                                    }
                                                    currency={currency}
                                                />
                                            ),
                                        )}
                                    </CardContent>
                                </Card>
                            )}
                        </div>
                    )}
                </Deferred>

                <div className="grid gap-6 lg:grid-cols-3">
                    <Card
                        className={
                            canViewAuditLogs ? 'lg:col-span-2' : 'lg:col-span-3'
                        }
                    >
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <ClipboardList
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                {t('dashboard.recent_requests')}
                            </CardTitle>
                            <CardDescription>
                                {tenant?.name} · {metrics.departments_count}{' '}
                                {t('nav.departments')} · {metrics.vendors_count}{' '}
                                {t('nav.vendors')}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {recentRequests.length === 0 ? (
                                <EmptyState
                                    message={t('dashboard.empty_requests')}
                                />
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead>
                                            <tr className="border-b text-xs text-muted-foreground uppercase">
                                                <th className="pb-2 font-medium">
                                                    PR
                                                </th>
                                                <th className="pb-2 font-medium">
                                                    {t('budgets.department')}
                                                </th>
                                                <th className="pb-2 text-right font-medium">
                                                    Total
                                                </th>
                                                <th className="pb-2 text-right font-medium">
                                                    Status
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {recentRequests.map((pr) => (
                                                <tr key={pr.ulid}>
                                                    <td className="py-3 pr-3">
                                                        <Link
                                                            href={`/purchase-requests/${pr.ulid}`}
                                                            className="font-medium text-primary hover:underline"
                                                        >
                                                            {pr.title}
                                                        </Link>
                                                        <p className="font-mono text-xs text-muted-foreground">
                                                            {pr.pr_number} ·{' '}
                                                            {pr.requester}
                                                        </p>
                                                    </td>
                                                    <td className="py-3 pr-3 text-muted-foreground">
                                                        {pr.department ?? '-'}
                                                    </td>
                                                    <td className="py-3 pr-3 text-right font-medium whitespace-nowrap tabular-nums">
                                                        {formatCurrency(
                                                            pr.total_amount,
                                                            pr.currency,
                                                        )}
                                                    </td>
                                                    <td className="py-3 text-right">
                                                        <StatusBadge
                                                            value={pr.status}
                                                        />
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {canViewAuditLogs && (
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between gap-2">
                                <div>
                                    <CardTitle className="flex items-center gap-1.5 text-base">
                                        <ShieldCheck
                                            className="size-4 text-primary"
                                            aria-hidden="true"
                                        />
                                        {t('dashboard.recent_activity')}
                                    </CardTitle>
                                    <CardDescription>
                                        {t('nav.audit_logs')}
                                    </CardDescription>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    asChild
                                    className="min-h-9 cursor-pointer text-xs"
                                >
                                    <Link href="/audit-logs">
                                        {t('dashboard.view_all_audit')}
                                    </Link>
                                </Button>
                            </CardHeader>
                            <CardContent>
                                {recentAuditLogs.length === 0 ? (
                                    <EmptyState
                                        message={t('dashboard.empty_activity')}
                                    />
                                ) : (
                                    <ol className="space-y-3">
                                        {recentAuditLogs.map((log) => (
                                            <li
                                                key={log.id}
                                                className="border-l-2 pl-3 text-sm"
                                            >
                                                <p className="font-medium">
                                                    {log.actor_label}
                                                </p>
                                                <p className="font-mono text-xs text-muted-foreground">
                                                    {log.event}
                                                </p>
                                            </li>
                                        ))}
                                    </ol>
                                )}
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: '/dashboard',
        },
    ],
};
