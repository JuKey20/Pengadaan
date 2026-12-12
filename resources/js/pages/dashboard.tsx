import { Head, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    ClipboardList,
    Clock,
    FileText,
    Wallet,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';

type DashboardMetrics = {
    total_active_budget: number;
    pending_my_approvals: number;
    open_purchase_orders_count: number;
    open_purchase_orders_value: number;
    flagged_variances_count: number;
    departments_count: number;
    vendors_count: number;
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
    recentRequests: RecentRequestItem[];
    recentAuditLogs: RecentAuditItem[];
};

export default function Dashboard({
    metrics,
    recentRequests,
    recentAuditLogs,
}: DashboardProps) {
    const { tenant } = usePage().props;
    const { t, formatCurrency } = useTranslation();

    const currency = tenant?.default_currency ?? 'IDR';

    return (
        <>
            <Head title={t('dashboard.title')} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-2xl font-semibold tracking-tight">
                            {t('dashboard.title')}
                        </h1>
                        {tenant && tenant.trial_days_left > 0 && (
                            <Badge variant="secondary" className="font-normal">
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

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card>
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
                            <div className="text-2xl font-bold">
                                {formatCurrency(
                                    metrics.total_active_budget,
                                    currency,
                                )}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {metrics.departments_count}{' '}
                                {t('nav.departments')}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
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
                            <div className="text-2xl font-bold">
                                {metrics.pending_my_approvals}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {t('nav.approvals')}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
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
                            <div className="text-2xl font-bold">
                                {metrics.open_purchase_orders_count}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {formatCurrency(
                                    metrics.open_purchase_orders_value,
                                    currency,
                                )}
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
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
                                    className="size-4 text-muted-foreground"
                                    aria-hidden="true"
                                />
                            )}
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {metrics.flagged_variances_count}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {t('nav.vendor_invoices')}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <ClipboardList
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                {t('dashboard.recent_requests')}
                            </CardTitle>
                            <CardDescription>
                                {tenant?.name} · {metrics.vendors_count}{' '}
                                {t('nav.vendors')}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {recentRequests.length === 0 ? (
                                <p className="py-8 text-center text-sm text-muted-foreground">
                                    {t('dashboard.empty_requests')}
                                </p>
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
                                                        <p className="font-medium">
                                                            {pr.title}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {pr.pr_number} ·{' '}
                                                            {pr.requester}
                                                        </p>
                                                    </td>
                                                    <td className="py-3 pr-3 text-muted-foreground">
                                                        {pr.department ?? '-'}
                                                    </td>
                                                    <td className="py-3 pr-3 text-right font-medium tabular-nums">
                                                        {formatCurrency(
                                                            pr.total_amount,
                                                            pr.currency,
                                                        )}
                                                    </td>
                                                    <td className="py-3 text-right">
                                                        <Badge
                                                            variant={
                                                                pr.status ===
                                                                'pending_approval'
                                                                    ? 'secondary'
                                                                    : 'outline'
                                                            }
                                                        >
                                                            {t(
                                                                `status.${pr.status}`,
                                                                pr.status,
                                                            )}
                                                        </Badge>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                {t('dashboard.recent_activity')}
                            </CardTitle>
                            <CardDescription>
                                {t('nav.audit_logs')}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {recentAuditLogs.length === 0 ? (
                                <p className="py-8 text-center text-sm text-muted-foreground">
                                    {t('dashboard.empty_activity')}
                                </p>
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
