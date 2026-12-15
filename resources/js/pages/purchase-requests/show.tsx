import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Check,
    CheckCircle2,
    Copy,
    CopyPlus,
    ExternalLink,
    Pencil,
    RefreshCw,
    Send,
    XCircle,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import { BudgetProgressBar } from '@/components/pengadaan/budget-progress-bar';
import { FormDialog } from '@/components/pengadaan/form-dialog';
import { FormField } from '@/components/pengadaan/form-field';
import { PageHeader } from '@/components/pengadaan/page-header';
import { StatusBadge } from '@/components/pengadaan/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';

type PrDetailProps = {
    purchaseRequest: {
        ulid: string;
        pr_no: string;
        title: string;
        reason: string | null;
        buy_type: 'goods' | 'service';
        need_dt: string | null;
        currency: string;
        subtotal: number;
        tax_pct: number;
        tax_amt: number;
        total_amt: number;
        status: string;
        over_bgt: boolean;
        submit_at: string | null;
        aprv_at: string | null;
        rej_at: string | null;
        rej_note: string | null;
        created_at: string | null;
        department: { id: number; code: string; name: string } | null;
        requester: { id: number; name: string; email: string } | null;
        vendor: { id: number; code: string; name: string } | null;
        purchase_order: { ulid: string; po_no: string; status: string } | null;
        items: Array<{
            id: number;
            item_name: string;
            desc: string | null;
            unit: string;
            qty: number;
            unit_price: number;
            line_total: number;
        }>;
        approval_steps: Array<{
            id: number;
            step_no: number;
            approver_id: number;
            approver_name: string;
            status: string;
            note: string | null;
            via: string | null;
            decided_at: string | null;
            is_active: boolean;
        }>;
    };
    budgetImpact: {
        has_budget: boolean;
        currency: string;
        allocated: number;
        committed: number;
        spent: number;
        available: number;
        remaining_after: number;
        is_over_budget: boolean;
        utilization_percent: number;
    } | null;
    activeStepId: number | null;
    devApprovalUrl: string | null;
    canShowDevMagicLink: boolean;
    abilities: {
        can_edit: boolean;
        can_submit: boolean;
        can_cancel: boolean;
        can_duplicate: boolean;
        can_decide: boolean;
        can_issue_po: boolean;
    };
};

export default function PurchaseRequestShow({
    purchaseRequest,
    budgetImpact,
    activeStepId,
    devApprovalUrl,
    canShowDevMagicLink,
    abilities,
}: PrDetailProps) {
    const { t, formatCurrency } = useTranslation();
    const [rejectOpen, setRejectOpen] = useState(false);
    const [actionBusy, setActionBusy] = useState(false);

    const rejectForm = useForm({
        decision: 'reject',
        note: '',
    });

    const handleApprove = (): void => {
        if (activeStepId === null) {
            return;
        }
        setActionBusy(true);
        router.post(
            `/approvals/${activeStepId}/decide`,
            { decision: 'approve' },
            {
                preserveScroll: true,
                onFinish: () => setActionBusy(false),
            },
        );
    };

    const handleRejectSubmit = (e: FormEvent): void => {
        e.preventDefault();
        if (activeStepId === null) {
            return;
        }
        rejectForm.post(`/approvals/${activeStepId}/decide`, {
            preserveScroll: true,
            onSuccess: () => {
                setRejectOpen(false);
                rejectForm.reset('note');
            },
        });
    };

    const handleCopyDevLink = async (): Promise<void> => {
        if (!devApprovalUrl) {
            return;
        }
        try {
            await navigator.clipboard.writeText(devApprovalUrl);
            toast.success(t('pr.link_copied'));
        } catch {
            toast.error('Clipboard unavailable');
        }
    };

    return (
        <>
            <Head
                title={`${purchaseRequest.pr_no} · ${purchaseRequest.title}`}
            />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={`${purchaseRequest.pr_no} · ${purchaseRequest.title}`}
                    subtitle={
                        purchaseRequest.department
                            ? `${purchaseRequest.department.code} · ${purchaseRequest.department.name}`
                            : undefined
                    }
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                variant="outline"
                                asChild
                                className="min-h-11 cursor-pointer"
                            >
                                <Link href="/purchase-requests">
                                    <ArrowLeft
                                        className="mr-1.5 size-4"
                                        aria-hidden="true"
                                    />
                                    {t('pr.back_to_list')}
                                </Link>
                            </Button>

                            {abilities.can_edit && (
                                <Button
                                    variant="outline"
                                    asChild
                                    className="min-h-11 cursor-pointer"
                                >
                                    <Link
                                        href={`/purchase-requests/${purchaseRequest.ulid}/edit`}
                                    >
                                        <Pencil
                                            className="mr-1.5 size-4"
                                            aria-hidden="true"
                                        />
                                        {t('pr.edit')}
                                    </Link>
                                </Button>
                            )}

                            {abilities.can_submit && (
                                <Button
                                    type="button"
                                    disabled={actionBusy}
                                    onClick={() => {
                                        setActionBusy(true);
                                        router.post(
                                            `/purchase-requests/${purchaseRequest.ulid}/submit`,
                                            {},
                                            {
                                                preserveScroll: true,
                                                onFinish: () =>
                                                    setActionBusy(false),
                                            },
                                        );
                                    }}
                                    className="min-h-11 cursor-pointer gap-1.5"
                                >
                                    <Send
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    {t('pr.submit_for_approval')}
                                </Button>
                            )}

                            {abilities.can_duplicate && (
                                <Button
                                    type="button"
                                    disabled={actionBusy}
                                    onClick={() => {
                                        setActionBusy(true);
                                        router.post(
                                            `/purchase-requests/${purchaseRequest.ulid}/duplicate`,
                                            {},
                                            {
                                                onFinish: () =>
                                                    setActionBusy(false),
                                            },
                                        );
                                    }}
                                    className="min-h-11 cursor-pointer gap-1.5"
                                >
                                    <CopyPlus
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    {t('pr.duplicate_action')}
                                </Button>
                            )}

                            {abilities.can_cancel && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    disabled={actionBusy}
                                    onClick={() => {
                                        setActionBusy(true);
                                        router.post(
                                            `/purchase-requests/${purchaseRequest.ulid}/cancel`,
                                            {},
                                            {
                                                preserveScroll: true,
                                                onFinish: () =>
                                                    setActionBusy(false),
                                            },
                                        );
                                    }}
                                    className="min-h-11 cursor-pointer text-destructive hover:text-destructive"
                                >
                                    {t('pr.cancel_action')}
                                </Button>
                            )}
                        </div>
                    }
                />

                {purchaseRequest.purchase_order && (
                    <div
                        role="status"
                        className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-primary/40 bg-primary/10 p-4 text-sm text-foreground"
                    >
                        <div className="flex items-center gap-2.5">
                            <CheckCircle2
                                className="size-5 shrink-0 text-primary"
                                aria-hidden="true"
                            />
                            <span>
                                {t('status.converted_to_po')}:{' '}
                                <strong className="font-mono">
                                    {purchaseRequest.purchase_order.po_no}
                                </strong>
                            </span>
                        </div>
                        <Button
                            asChild
                            size="sm"
                            className="min-h-11 cursor-pointer"
                        >
                            <Link
                                href={`/purchase-orders/${purchaseRequest.purchase_order.ulid}`}
                            >
                                {t('po.view_po')} (
                                {purchaseRequest.purchase_order.po_no})
                            </Link>
                        </Button>
                    </div>
                )}

                {purchaseRequest.status === 'approved' &&
                    !purchaseRequest.purchase_order && (
                        <div
                            role="status"
                            className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-primary/40 bg-primary/10 p-4 text-sm text-foreground"
                        >
                            <div className="flex items-start gap-2.5">
                                <CheckCircle2
                                    className="mt-0.5 size-5 shrink-0 text-primary"
                                    aria-hidden="true"
                                />
                                <span>{t('pr.ready_for_po')}</span>
                            </div>
                            {abilities.can_issue_po && (
                                <Button
                                    asChild
                                    size="sm"
                                    className="min-h-11 cursor-pointer"
                                >
                                    <Link href="/purchase-orders">
                                        {t('po.issue_po_action')}
                                    </Link>
                                </Button>
                            )}
                        </div>
                    )}

                {purchaseRequest.status === 'rejected' && (
                    <div
                        role="alert"
                        className="flex items-start gap-2.5 rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
                    >
                        <XCircle
                            className="mt-0.5 size-5 shrink-0"
                            aria-hidden="true"
                        />
                        <div>
                            <p className="font-semibold">
                                {t('pr.rejected_banner')}
                            </p>
                            {purchaseRequest.rej_note && (
                                <p className="mt-1">
                                    {t('pr.rejection_reason')}:{' '}
                                    {purchaseRequest.rej_note}
                                </p>
                            )}
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="space-y-6 lg:col-span-8">
                        <Card>
                            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                                <CardTitle className="text-base">
                                    {t('pr.items_heading')}
                                </CardTitle>
                                <div className="flex flex-wrap items-center gap-2">
                                    <StatusBadge
                                        value={purchaseRequest.buy_type}
                                        namespace="catalog"
                                    />
                                    <StatusBadge
                                        value={purchaseRequest.status}
                                    />
                                    {purchaseRequest.over_bgt && (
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
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                                    <div>
                                        <dt className="text-xs text-muted-foreground">
                                            Pemohon
                                        </dt>
                                        <dd className="font-medium">
                                            {purchaseRequest.requester?.name ??
                                                t('common.none')}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs text-muted-foreground">
                                            {t('pr.vendor_optional')}
                                        </dt>
                                        <dd className="font-medium">
                                            {purchaseRequest.vendor?.name ??
                                                t('pr.vendor_none')}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs text-muted-foreground">
                                            {t('pr.need_date')}
                                        </dt>
                                        <dd className="font-medium tabular-nums">
                                            {purchaseRequest.need_dt ??
                                                t('common.none')}
                                        </dd>
                                    </div>
                                </dl>

                                {purchaseRequest.reason && (
                                    <div className="rounded-md border border-border bg-muted/30 p-3 text-sm">
                                        <p className="text-xs font-medium text-muted-foreground">
                                            {t('pr.reason')}
                                        </p>
                                        <p className="mt-1">
                                            {purchaseRequest.reason}
                                        </p>
                                    </div>
                                )}

                                <div className="overflow-x-auto rounded-md border border-border">
                                    <table className="w-full text-left text-sm">
                                        <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground uppercase">
                                            <tr>
                                                <th className="px-3 py-2.5 font-medium">
                                                    {t('pr.item_name')}
                                                </th>
                                                <th className="px-3 py-2.5 text-right font-medium">
                                                    {t('pr.qty')}
                                                </th>
                                                <th className="px-3 py-2.5 text-right font-medium">
                                                    {t('pr.unit_price')}
                                                </th>
                                                <th className="px-3 py-2.5 text-right font-medium">
                                                    {t('pr.line_total')}
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {purchaseRequest.items.map(
                                                (item) => (
                                                    <tr key={item.id}>
                                                        <td className="px-3 py-2.5">
                                                            <p className="font-medium">
                                                                {item.item_name}
                                                            </p>
                                                            {item.desc && (
                                                                <p className="text-xs text-muted-foreground">
                                                                    {item.desc}
                                                                </p>
                                                            )}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                                                            {item.qty}{' '}
                                                            {item.unit}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                                                            {formatCurrency(
                                                                item.unit_price,
                                                                purchaseRequest.currency,
                                                            )}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-right font-medium whitespace-nowrap tabular-nums">
                                                            {formatCurrency(
                                                                item.line_total,
                                                                purchaseRequest.currency,
                                                            )}
                                                        </td>
                                                    </tr>
                                                ),
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="ml-auto max-w-xs space-y-1.5 text-sm tabular-nums">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            {t('pr.subtotal')}
                                        </span>
                                        <span>
                                            {formatCurrency(
                                                purchaseRequest.subtotal,
                                                purchaseRequest.currency,
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            {t('pr.tax')} (
                                            {purchaseRequest.tax_pct}%)
                                        </span>
                                        <span>
                                            {formatCurrency(
                                                purchaseRequest.tax_amt,
                                                purchaseRequest.currency,
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
                                        <span>{t('pr.grand_total')}</span>
                                        <span>
                                            {formatCurrency(
                                                purchaseRequest.total_amt,
                                                purchaseRequest.currency,
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="space-y-6 lg:col-span-4">
                        {abilities.can_decide && activeStepId !== null && (
                            <Card className="border-primary/40">
                                <CardHeader>
                                    <CardTitle className="text-base">
                                        {t('approvals.pending_tab')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="flex flex-col gap-2">
                                    <Button
                                        type="button"
                                        disabled={actionBusy}
                                        onClick={handleApprove}
                                        className="min-h-11 w-full cursor-pointer gap-1.5"
                                    >
                                        <Check
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        {t('approvals.approve')}
                                    </Button>

                                    <FormDialog
                                        open={rejectOpen}
                                        onOpenChange={setRejectOpen}
                                        title={t('approvals.reject_title')}
                                        description={t('approvals.reject_desc')}
                                        action={`/approvals/${activeStepId}/decide`}
                                        onSubmit={handleRejectSubmit}
                                        processing={rejectForm.processing}
                                        submitLabel={t('approvals.reject')}
                                        trigger={
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                className="min-h-11 w-full cursor-pointer gap-1.5"
                                            >
                                                <XCircle
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                {t('approvals.reject')}
                                            </Button>
                                        }
                                    >
                                        <FormField
                                            id="reject-note"
                                            label={t(
                                                'approvals.reject_reason_label',
                                            )}
                                            required
                                            error={rejectForm.errors.note}
                                        >
                                            <textarea
                                                id="reject-note"
                                                name="note"
                                                rows={3}
                                                required
                                                aria-invalid={
                                                    rejectForm.errors.note
                                                        ? 'true'
                                                        : 'false'
                                                }
                                                value={rejectForm.data.note}
                                                onChange={(e) =>
                                                    rejectForm.setData(
                                                        'note',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder={t(
                                                    'approvals.reject_reason_placeholder',
                                                )}
                                                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                                            />
                                        </FormField>
                                    </FormDialog>
                                </CardContent>
                            </Card>
                        )}

                        {budgetImpact && budgetImpact.has_budget && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">
                                        {t('pr.budget_impact')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <BudgetProgressBar
                                        allocated={budgetImpact.allocated}
                                        available={budgetImpact.remaining_after}
                                        utilizationPercent={
                                            budgetImpact.utilization_percent
                                        }
                                        currency={budgetImpact.currency}
                                        label={t('pr.remaining_after')}
                                    />
                                </CardContent>
                            </Card>
                        )}

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">
                                    {t('pr.approval_timeline')}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {purchaseRequest.approval_steps.length === 0 ? (
                                    <p className="text-xs text-muted-foreground">
                                        {t('common.none')}
                                    </p>
                                ) : (
                                    <ol className="space-y-3">
                                        {purchaseRequest.approval_steps.map(
                                            (step) => (
                                                <li
                                                    key={step.id}
                                                    className="rounded-md border border-border p-3 text-sm"
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="font-medium">
                                                            {t('pr.step_label')}{' '}
                                                            {step.step_no}:{' '}
                                                            {step.approver_name}
                                                        </span>
                                                        <div className="flex items-center gap-1">
                                                            {step.is_active && (
                                                                <Badge variant="default">
                                                                    {t(
                                                                        'pr.current_turn',
                                                                    )}
                                                                </Badge>
                                                            )}
                                                            <StatusBadge
                                                                value={
                                                                    step.status
                                                                }
                                                            />
                                                        </div>
                                                    </div>
                                                    {step.note && (
                                                        <p className="mt-1.5 text-xs text-muted-foreground">
                                                            {step.note}
                                                        </p>
                                                    )}
                                                </li>
                                            ),
                                        )}
                                    </ol>
                                )}
                            </CardContent>
                        </Card>

                        {canShowDevMagicLink && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm">
                                        {t('pr.dev_magic_link_title')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <p className="text-xs text-muted-foreground">
                                        {t('pr.dev_magic_link_desc')}
                                    </p>
                                    {devApprovalUrl ? (
                                        <div className="flex flex-wrap gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={handleCopyDevLink}
                                                className="min-h-11 flex-1 cursor-pointer gap-1.5"
                                            >
                                                <Copy
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                {t('pr.copy_link')}
                                            </Button>
                                            <Button
                                                variant="secondary"
                                                asChild
                                                className="min-h-11 cursor-pointer gap-1.5"
                                            >
                                                <a
                                                    href={devApprovalUrl}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                >
                                                    <ExternalLink
                                                        className="size-4"
                                                        aria-hidden="true"
                                                    />
                                                    Buka
                                                </a>
                                            </Button>
                                        </div>
                                    ) : (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={actionBusy}
                                            onClick={() => {
                                                setActionBusy(true);
                                                router.post(
                                                    `/purchase-requests/${purchaseRequest.ulid}/dev-magic-link`,
                                                    {},
                                                    {
                                                        preserveScroll: true,
                                                        onFinish: () =>
                                                            setActionBusy(
                                                                false,
                                                            ),
                                                    },
                                                );
                                            }}
                                            className="min-h-11 w-full cursor-pointer gap-1.5"
                                        >
                                            <RefreshCw
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            {t('pr.generate_dev_link')}
                                        </Button>
                                    )}
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

PurchaseRequestShow.layout = {
    breadcrumbs: [
        { title: 'Purchase Requests', href: '/purchase-requests' },
        { title: 'Detail', href: '/purchase-requests' },
    ],
};
