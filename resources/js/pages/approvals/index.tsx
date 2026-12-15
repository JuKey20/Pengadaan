import { Head, Link, router, useForm } from '@inertiajs/react';
import { AlertTriangle, Check, XCircle } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { EmptyState } from '@/components/pengadaan/empty-state';
import { FormDialog } from '@/components/pengadaan/form-dialog';
import { FormField } from '@/components/pengadaan/form-field';
import { PageHeader } from '@/components/pengadaan/page-header';
import { StatusBadge } from '@/components/pengadaan/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';

type PendingStepRow = {
    step_id: number;
    step_no: number;
    pr_ulid: string;
    pr_no: string;
    title: string;
    reason: string | null;
    buy_type: 'goods' | 'service';
    department: string | null;
    requester: string | null;
    currency: string;
    total_amt: number;
    over_bgt: boolean;
    submit_at: string | null;
    items: Array<{
        id: number;
        item_name: string;
        unit: string;
        qty: number;
        line_total: number;
    }>;
};

type HistoryRow = {
    step_id: number;
    step_no: number;
    status: string;
    note: string | null;
    via: string | null;
    decided_at: string | null;
    pr_ulid: string;
    pr_no: string;
    title: string;
    department: string | null;
    requester: string | null;
    currency: string;
    total_amt: number;
};

type ApprovalsInboxProps = {
    pendingSteps: PendingStepRow[];
    recentHistory: HistoryRow[];
};

export default function ApprovalsIndex({
    pendingSteps,
    recentHistory,
}: ApprovalsInboxProps) {
    const { t, formatCurrency } = useTranslation();
    const [busyStepId, setBusyStepId] = useState<number | null>(null);
    const [rejectStepId, setRejectStepId] = useState<number | null>(null);

    const rejectForm = useForm({
        decision: 'reject',
        note: '',
    });

    const handleApprove = (stepId: number): void => {
        setBusyStepId(stepId);
        router.post(
            `/approvals/${stepId}/decide`,
            { decision: 'approve' },
            {
                preserveScroll: true,
                onFinish: () => setBusyStepId(null),
            },
        );
    };

    const handleRejectSubmit = (e: FormEvent): void => {
        e.preventDefault();
        if (rejectStepId === null) {
            return;
        }
        rejectForm.post(`/approvals/${rejectStepId}/decide`, {
            preserveScroll: true,
            onSuccess: () => {
                setRejectStepId(null);
                rejectForm.reset('note');
            },
        });
    };

    return (
        <>
            <Head title={t('approvals.title')} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={t('approvals.title')}
                    subtitle={t('approvals.subtitle')}
                />

                <section
                    aria-labelledby="pending-approvals-heading"
                    className="space-y-4"
                >
                    <h2
                        id="pending-approvals-heading"
                        className="text-base font-semibold"
                    >
                        {t('approvals.pending_tab')} ({pendingSteps.length})
                    </h2>

                    {pendingSteps.length === 0 ? (
                        <Card>
                            <CardContent>
                                <EmptyState
                                    message={t('approvals.empty_pending')}
                                />
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            {pendingSteps.map((item) => (
                                <Card key={item.step_id}>
                                    <CardHeader className="flex flex-row items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="font-mono text-xs text-muted-foreground">
                                                {item.pr_no} ·{' '}
                                                {t('pr.step_label')}{' '}
                                                {item.step_no}
                                            </p>
                                            <CardTitle className="mt-1 text-base">
                                                <Link
                                                    href={`/purchase-requests/${item.pr_ulid}`}
                                                    className="hover:text-primary"
                                                >
                                                    {item.title}
                                                </Link>
                                            </CardTitle>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                {item.requester} ·{' '}
                                                {item.department}
                                            </p>
                                        </div>
                                        <div className="shrink-0 text-right">
                                            <p className="text-base font-semibold tabular-nums">
                                                {formatCurrency(
                                                    item.total_amt,
                                                    item.currency,
                                                )}
                                            </p>
                                            <div className="mt-1 flex justify-end gap-1">
                                                <StatusBadge
                                                    value={item.buy_type}
                                                    namespace="catalog"
                                                />
                                                {item.over_bgt && (
                                                    <Badge
                                                        variant="destructive"
                                                        className="gap-1"
                                                    >
                                                        <AlertTriangle
                                                            className="size-3"
                                                            aria-hidden="true"
                                                        />
                                                        Over-Budget
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        {item.reason && (
                                            <p className="text-sm text-muted-foreground">
                                                {item.reason}
                                            </p>
                                        )}

                                        <ul className="divide-y divide-border rounded-md border border-border text-xs">
                                            {item.items
                                                .slice(0, 4)
                                                .map((line) => (
                                                    <li
                                                        key={line.id}
                                                        className="flex justify-between gap-2 px-3 py-2"
                                                    >
                                                        <span className="truncate">
                                                            {line.item_name} (
                                                            {line.qty}{' '}
                                                            {line.unit})
                                                        </span>
                                                        <span className="shrink-0 font-medium tabular-nums">
                                                            {formatCurrency(
                                                                line.line_total,
                                                                item.currency,
                                                            )}
                                                        </span>
                                                    </li>
                                                ))}
                                        </ul>

                                        <div className="flex flex-wrap gap-2">
                                            <Button
                                                type="button"
                                                disabled={
                                                    busyStepId === item.step_id
                                                }
                                                onClick={() =>
                                                    handleApprove(item.step_id)
                                                }
                                                className="min-h-11 flex-1 cursor-pointer gap-1.5"
                                            >
                                                <Check
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                {t('approvals.approve')}
                                            </Button>

                                            <Button
                                                type="button"
                                                variant="destructive"
                                                disabled={
                                                    busyStepId === item.step_id
                                                }
                                                onClick={() => {
                                                    rejectForm.clearErrors();
                                                    rejectForm.reset('note');
                                                    setRejectStepId(
                                                        item.step_id,
                                                    );
                                                }}
                                                className="min-h-11 flex-1 cursor-pointer gap-1.5"
                                            >
                                                <XCircle
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                {t('approvals.reject')}
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </section>

                <FormDialog
                    open={rejectStepId !== null}
                    onOpenChange={(open) => {
                        if (!open) {
                            setRejectStepId(null);
                        }
                    }}
                    title={t('approvals.reject_title')}
                    description={t('approvals.reject_desc')}
                    action={
                        rejectStepId !== null
                            ? `/approvals/${rejectStepId}/decide`
                            : '/approvals'
                    }
                    onSubmit={handleRejectSubmit}
                    processing={rejectForm.processing}
                    submitLabel={t('approvals.reject')}
                    trigger={<span className="hidden" />}
                >
                    <FormField
                        id="inbox-reject-note"
                        label={t('approvals.reject_reason_label')}
                        required
                        error={rejectForm.errors.note}
                    >
                        <textarea
                            id="inbox-reject-note"
                            name="note"
                            rows={3}
                            required
                            aria-invalid={
                                rejectForm.errors.note ? 'true' : 'false'
                            }
                            value={rejectForm.data.note}
                            onChange={(e) =>
                                rejectForm.setData('note', e.target.value)
                            }
                            placeholder={t(
                                'approvals.reject_reason_placeholder',
                            )}
                            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                        />
                    </FormField>
                </FormDialog>

                <section
                    aria-labelledby="approval-history-heading"
                    className="space-y-3"
                >
                    <h2
                        id="approval-history-heading"
                        className="text-base font-semibold"
                    >
                        {t('approvals.history_tab')}
                    </h2>

                    {recentHistory.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            {t('approvals.empty_history')}
                        </p>
                    ) : (
                        <Card>
                            <CardContent className="p-0">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground uppercase">
                                            <tr>
                                                <th className="px-4 py-3 font-medium">
                                                    {t('pr.number')}
                                                </th>
                                                <th className="px-4 py-3 font-medium">
                                                    {t('pr.pr_title')}
                                                </th>
                                                <th className="px-4 py-3 text-right font-medium">
                                                    {t('pr.grand_total')}
                                                </th>
                                                <th className="px-4 py-3 font-medium">
                                                    Status
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {recentHistory.map((row) => (
                                                <tr key={row.step_id}>
                                                    <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                                                        <Link
                                                            href={`/purchase-requests/${row.pr_ulid}`}
                                                            className="text-primary hover:underline"
                                                        >
                                                            {row.pr_no}
                                                        </Link>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <p className="font-medium">
                                                            {row.title}
                                                        </p>
                                                        {row.note && (
                                                            <p className="text-xs text-muted-foreground">
                                                                {row.note}
                                                            </p>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                                                        {formatCurrency(
                                                            row.total_amt,
                                                            row.currency,
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 whitespace-nowrap">
                                                        <StatusBadge
                                                            value={row.status}
                                                        />
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </section>
            </div>
        </>
    );
}

ApprovalsIndex.layout = {
    breadcrumbs: [{ title: 'Approval Inbox', href: '/approvals' }],
};
