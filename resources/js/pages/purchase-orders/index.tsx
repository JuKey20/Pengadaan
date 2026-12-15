import { Head, Link, router, useForm } from '@inertiajs/react';
import { ReceiptText, Search } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { EmptyState } from '@/components/pengadaan/empty-state';
import { FormDialog } from '@/components/pengadaan/form-dialog';
import { FormField } from '@/components/pengadaan/form-field';
import { PageHeader } from '@/components/pengadaan/page-header';
import { StatusBadge } from '@/components/pengadaan/status-badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/use-translation';

type PurchaseOrderRow = {
    ulid: string;
    po_no: string;
    pr_no: string | null;
    pr_ulid: string | null;
    vendor: string;
    department: string;
    buy_type: 'goods' | 'service';
    currency: string;
    total_amt: number;
    status: string;
    v_eta_dt: string | null;
    invoices_count: number;
    created_at: string | null;
};

type ApprovedQueueRow = {
    ulid: string;
    pr_no: string;
    title: string;
    buy_type: 'goods' | 'service';
    department: string;
    requester: string;
    currency: string;
    total_amt: number;
    vendor_id: number | null;
};

type VendorOption = {
    id: number;
    code: string;
    name: string;
    pay_days: number;
};

type PurchaseOrdersIndexProps = {
    purchaseOrders: PurchaseOrderRow[];
    approvedQueue: ApprovedQueueRow[];
    vendors: VendorOption[];
    canManageFinance: boolean;
    filters: {
        status: string;
        buy_type: string;
        q: string;
    };
};

export default function PurchaseOrdersIndex({
    purchaseOrders,
    approvedQueue,
    vendors,
    canManageFinance,
    filters,
}: PurchaseOrdersIndexProps) {
    const { t, formatCurrency } = useTranslation();
    const [status, setStatus] = useState(filters.status);
    const [buyType, setBuyType] = useState(filters.buy_type);
    const [query, setQuery] = useState(filters.q);
    const [issuingPr, setIssuingPr] = useState<ApprovedQueueRow | null>(null);

    const issueForm = useForm({
        vendor_id: vendors[0] ? String(vendors[0].id) : '',
        pay_days: vendors[0] ? String(vendors[0].pay_days) : '14',
        ship_addr: '',
        notes: '',
    });

    const handleFilterSubmit = (e: FormEvent): void => {
        e.preventDefault();
        router.get(
            '/purchase-orders',
            {
                status: status !== 'all' ? status : undefined,
                buy_type: buyType !== 'all' ? buyType : undefined,
                q: query.trim() !== '' ? query.trim() : undefined,
            },
            { preserveState: true, replace: true },
        );
    };

    const openIssueDialog = (pr: ApprovedQueueRow): void => {
        const defaultVendor =
            vendors.find((v) => v.id === pr.vendor_id) ?? vendors[0] ?? null;
        issueForm.clearErrors();
        issueForm.setData({
            vendor_id: defaultVendor ? String(defaultVendor.id) : '',
            pay_days: defaultVendor ? String(defaultVendor.pay_days) : '14',
            ship_addr: '',
            notes: '',
        });
        setIssuingPr(pr);
    };

    const handleIssueSubmit = (e: FormEvent): void => {
        e.preventDefault();
        if (!issuingPr) {
            return;
        }
        issueForm.post(`/purchase-requests/${issuingPr.ulid}/issue-po`, {
            onSuccess: () => setIssuingPr(null),
        });
    };

    return (
        <>
            <Head title={t('po.title')} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader title={t('po.title')} subtitle={t('po.subtitle')} />

                {canManageFinance && approvedQueue.length > 0 && (
                    <Card className="border-primary/40">
                        <CardHeader>
                            <CardTitle className="text-base">
                                {t('po.ready_queue_title')} (
                                {approvedQueue.length})
                            </CardTitle>
                            <CardDescription>
                                {t('po.ready_queue_desc')}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {approvedQueue.map((pr) => (
                                <div
                                    key={pr.ulid}
                                    className="flex flex-col justify-between gap-3 rounded-md border border-border p-3 sm:flex-row sm:items-center"
                                >
                                    <div className="min-w-0">
                                        <p className="font-mono text-xs text-muted-foreground">
                                            {pr.pr_no} · {pr.department} ·{' '}
                                            {pr.requester}
                                        </p>
                                        <p className="font-medium">
                                            {pr.title}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-3">
                                        <span className="font-semibold tabular-nums">
                                            {formatCurrency(
                                                pr.total_amt,
                                                pr.currency,
                                            )}
                                        </span>
                                        <Button
                                            type="button"
                                            onClick={() => openIssueDialog(pr)}
                                            className="min-h-11 cursor-pointer gap-1.5"
                                        >
                                            <ReceiptText
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            {t('po.issue_po_action')}
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                )}

                <FormDialog
                    open={issuingPr !== null}
                    onOpenChange={(open) => {
                        if (!open) {
                            setIssuingPr(null);
                        }
                    }}
                    title={
                        issuingPr
                            ? `${t('po.issue_po_title')} (${issuingPr.pr_no})`
                            : t('po.issue_po_title')
                    }
                    description={t('po.issue_po_desc')}
                    action={
                        issuingPr
                            ? `/purchase-requests/${issuingPr.ulid}/issue-po`
                            : '/purchase-orders'
                    }
                    onSubmit={handleIssueSubmit}
                    processing={issueForm.processing}
                    submitLabel={t('po.issue_po_action')}
                    trigger={<span className="hidden" />}
                >
                    <FormField
                        id="issue-vendor"
                        label={t('po.select_vendor')}
                        required
                        error={issueForm.errors.vendor_id}
                    >
                        <select
                            id="issue-vendor"
                            name="vendor_id"
                            required
                            aria-invalid={
                                issueForm.errors.vendor_id ? 'true' : 'false'
                            }
                            value={issueForm.data.vendor_id}
                            onChange={(e) => {
                                const selected = vendors.find(
                                    (v) => String(v.id) === e.target.value,
                                );
                                issueForm.setData({
                                    ...issueForm.data,
                                    vendor_id: e.target.value,
                                    pay_days: selected
                                        ? String(selected.pay_days)
                                        : issueForm.data.pay_days,
                                });
                            }}
                            className="flex min-h-11 w-full cursor-pointer rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                        >
                            {vendors.map((v) => (
                                <option key={v.id} value={String(v.id)}>
                                    {v.code} · {v.name} (NET {v.pay_days})
                                </option>
                            ))}
                        </select>
                    </FormField>

                    <FormField
                        id="issue-pay-days"
                        name="pay_days"
                        type="text"
                        inputMode="numeric"
                        label={t('po.pay_days')}
                        value={issueForm.data.pay_days}
                        onChange={(e) =>
                            issueForm.setData('pay_days', e.target.value)
                        }
                        error={issueForm.errors.pay_days}
                    />

                    <FormField
                        id="issue-ship-addr"
                        label={t('po.ship_addr')}
                        error={issueForm.errors.ship_addr}
                    >
                        <textarea
                            id="issue-ship-addr"
                            name="ship_addr"
                            rows={2}
                            aria-invalid={
                                issueForm.errors.ship_addr ? 'true' : 'false'
                            }
                            value={issueForm.data.ship_addr}
                            onChange={(e) =>
                                issueForm.setData('ship_addr', e.target.value)
                            }
                            placeholder={t('po.ship_addr_placeholder')}
                            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                        />
                    </FormField>

                    <FormField
                        id="issue-notes"
                        label={t('po.notes')}
                        error={issueForm.errors.notes}
                    >
                        <textarea
                            id="issue-notes"
                            name="notes"
                            rows={2}
                            aria-invalid={
                                issueForm.errors.notes ? 'true' : 'false'
                            }
                            value={issueForm.data.notes}
                            onChange={(e) =>
                                issueForm.setData('notes', e.target.value)
                            }
                            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                        />
                    </FormField>
                </FormDialog>

                <Card>
                    <CardContent className="pt-6">
                        <search>
                            <form
                                action="/purchase-orders"
                                method="GET"
                                onSubmit={handleFilterSubmit}
                                className="grid grid-cols-1 gap-3 md:grid-cols-12"
                            >
                                <div className="md:col-span-5">
                                    <label
                                        htmlFor="po-search"
                                        className="sr-only"
                                    >
                                        {t('po.search_placeholder')}
                                    </label>
                                    <Input
                                        id="po-search"
                                        name="q"
                                        type="search"
                                        value={query}
                                        onChange={(e) =>
                                            setQuery(e.target.value)
                                        }
                                        placeholder={t('po.search_placeholder')}
                                        autoCorrect="off"
                                        autoCapitalize="none"
                                        spellCheck={false}
                                        className="min-h-11 text-base md:text-sm"
                                    />
                                </div>
                                <div className="md:col-span-3">
                                    <label
                                        htmlFor="po-status-filter"
                                        className="sr-only"
                                    >
                                        {t('pr.filter_all_status')}
                                    </label>
                                    <select
                                        id="po-status-filter"
                                        name="status"
                                        value={status}
                                        onChange={(e) =>
                                            setStatus(e.target.value)
                                        }
                                        className="flex min-h-11 w-full cursor-pointer rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                                    >
                                        <option value="all">
                                            {t('pr.filter_all_status')}
                                        </option>
                                        <option value="issued">
                                            {t('status.issued')}
                                        </option>
                                        <option value="sent">
                                            {t('status.sent')}
                                        </option>
                                        <option value="vendor_confirmed">
                                            {t('status.vendor_confirmed')}
                                        </option>
                                        <option value="partially_received">
                                            {t('status.partially_received')}
                                        </option>
                                        <option value="received">
                                            {t('status.received')}
                                        </option>
                                        <option value="closed">
                                            {t('status.closed')}
                                        </option>
                                        <option value="cancelled">
                                            {t('status.cancelled')}
                                        </option>
                                    </select>
                                </div>
                                <div className="md:col-span-2">
                                    <label
                                        htmlFor="po-type-filter"
                                        className="sr-only"
                                    >
                                        {t('pr.filter_all_types')}
                                    </label>
                                    <select
                                        id="po-type-filter"
                                        name="buy_type"
                                        value={buyType}
                                        onChange={(e) =>
                                            setBuyType(e.target.value)
                                        }
                                        className="flex min-h-11 w-full cursor-pointer rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                                    >
                                        <option value="all">
                                            {t('pr.filter_all_types')}
                                        </option>
                                        <option value="goods">
                                            {t('catalog.goods')}
                                        </option>
                                        <option value="service">
                                            {t('catalog.service')}
                                        </option>
                                    </select>
                                </div>
                                <div className="md:col-span-2">
                                    <Button
                                        type="submit"
                                        variant="secondary"
                                        className="min-h-11 w-full cursor-pointer gap-1.5"
                                    >
                                        <Search
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        Filter
                                    </Button>
                                </div>
                            </form>
                        </search>
                    </CardContent>
                </Card>

                {purchaseOrders.length === 0 ? (
                    <Card>
                        <CardContent>
                            <EmptyState message={t('po.empty')} />
                        </CardContent>
                    </Card>
                ) : (
                    <Card>
                        <CardContent className="p-0">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground uppercase">
                                        <tr>
                                            <th className="px-4 py-3 font-medium">
                                                {t('po.number')}
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                {t('po.vendor')}
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                {t('po.department')}
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                {t('po.eta')}
                                            </th>
                                            <th className="px-4 py-3 text-right font-medium">
                                                {t('po.total')}
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                Status
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {purchaseOrders.map((po) => (
                                            <tr
                                                key={po.ulid}
                                                className="transition-colors hover:bg-muted/30"
                                            >
                                                <td className="px-4 py-3 font-mono text-xs font-medium whitespace-nowrap">
                                                    <Link
                                                        href={`/purchase-orders/${po.ulid}`}
                                                        className="text-primary underline-offset-4 hover:underline"
                                                    >
                                                        {po.po_no}
                                                    </Link>
                                                    {po.pr_no && (
                                                        <p className="text-[11px] text-muted-foreground">
                                                            {po.pr_no}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <Link
                                                        href={`/purchase-orders/${po.ulid}`}
                                                        className="font-medium hover:text-primary"
                                                    >
                                                        {po.vendor}
                                                    </Link>
                                                    <div className="mt-0.5">
                                                        <StatusBadge
                                                            value={po.buy_type}
                                                            namespace="catalog"
                                                        />
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-xs whitespace-nowrap text-muted-foreground">
                                                    {po.department}
                                                </td>
                                                <td className="px-4 py-3 text-xs whitespace-nowrap tabular-nums">
                                                    {po.v_eta_dt ?? '-'}
                                                </td>
                                                <td className="px-4 py-3 text-right font-medium whitespace-nowrap tabular-nums">
                                                    {formatCurrency(
                                                        po.total_amt,
                                                        po.currency,
                                                    )}
                                                    {po.invoices_count > 0 && (
                                                        <p className="text-[11px] font-normal text-muted-foreground">
                                                            {po.invoices_count}{' '}
                                                            {t('po.invoices')}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 whitespace-nowrap">
                                                    <StatusBadge
                                                        value={po.status}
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
            </div>
        </>
    );
}

PurchaseOrdersIndex.layout = {
    breadcrumbs: [{ title: 'Purchase Orders', href: '/purchase-orders' }],
};
