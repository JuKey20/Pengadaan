import { Head, Link, router, useForm } from '@inertiajs/react';
import { FilePlus2, Search } from 'lucide-react';
import type { ChangeEvent, FormEvent } from 'react';
import { useState } from 'react';
import { EmptyState } from '@/components/pengadaan/empty-state';
import { FormDialog } from '@/components/pengadaan/form-dialog';
import { FormField } from '@/components/pengadaan/form-field';
import { PageHeader } from '@/components/pengadaan/page-header';
import { StatusBadge } from '@/components/pengadaan/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';
import {
    compressImageBeforeUpload,
    formatByteSize,
    validateUploadBatch,
} from '@/lib/image-compressor';

type InvoiceListItem = {
    ulid: string;
    inv_no: string;
    inv_dt: string;
    due_dt: string | null;
    vendor: string;
    po_ulid: string;
    po_no: string;
    buy_type: 'goods' | 'service';
    currency: string;
    total_amt: number;
    match_stat: string;
    pay_stat: string;
    src_type: string;
    issues_count: number;
};

type ActivePoOption = {
    ulid: string;
    po_no: string;
    vendor: string;
    currency: string;
    items: Array<{
        id: number;
        item_name: string;
        unit: string;
        qty_ord: number;
        unit_price: number;
    }>;
};

type InvoicesIndexProps = {
    invoices: InvoiceListItem[];
    activePos: ActivePoOption[];
    canManageFinance: boolean;
    filters: {
        match_stat: string;
        pay_stat: string;
        q: string;
    };
};

type ManualLineDraft = {
    po_item_id: number;
    item_name: string;
    unit: string;
    qty_bill: string;
    unit_price: string;
};

export default function InvoicesIndex({
    invoices,
    activePos,
    canManageFinance,
    filters,
}: InvoicesIndexProps) {
    const { t, formatCurrency } = useTranslation();
    const today = new Date().toISOString().slice(0, 10);

    const [matchFilter, setMatchFilter] = useState(filters.match_stat);
    const [payFilter, setPayFilter] = useState(filters.pay_stat);
    const [query, setQuery] = useState(filters.q);

    const [manualOpen, setManualOpen] = useState(false);
    const [selectedPoUlid, setSelectedPoUlid] = useState(
        activePos[0]?.ulid ?? '',
    );
    const [compressing, setCompressing] = useState(false);
    const [fileInfo, setFileInfo] = useState<string | null>(null);
    const [fileError, setFileError] = useState<string | null>(null);

    const initialPo = activePos[0];

    const manualForm = useForm<{
        inv_no: string;
        inv_dt: string;
        due_dt: string;
        attachment: File | null;
        items: ManualLineDraft[];
    }>({
        inv_no: '',
        inv_dt: today,
        due_dt: '',
        attachment: null,
        items:
            initialPo?.items.map((item) => ({
                po_item_id: item.id,
                item_name: item.item_name,
                unit: item.unit,
                qty_bill: String(item.qty_ord),
                unit_price: String(item.unit_price),
            })) ?? [],
    });

    const handleFilterSubmit = (e: FormEvent): void => {
        e.preventDefault();
        router.get(
            '/invoices',
            {
                match_stat: matchFilter,
                pay_stat: payFilter,
                q: query,
            },
            { preserveState: true, replace: true },
        );
    };

    const handlePoSelect = (poUlid: string): void => {
        setSelectedPoUlid(poUlid);
        const found = activePos.find((po) => po.ulid === poUlid);
        manualForm.setData(
            'items',
            found
                ? found.items.map((item) => ({
                      po_item_id: item.id,
                      item_name: item.item_name,
                      unit: item.unit,
                      qty_bill: String(item.qty_ord),
                      unit_price: String(item.unit_price),
                  }))
                : [],
        );
    };

    const handleManualFileChange = async (
        e: ChangeEvent<HTMLInputElement>,
    ): Promise<void> => {
        const file = e.target.files?.[0];
        setFileInfo(null);
        setFileError(null);

        if (!file) {
            manualForm.setData('attachment', null);
            return;
        }

        const validationError = validateUploadBatch([file], { allowPdf: true });
        if (validationError !== null) {
            setFileError(t('vendor_portal.attachment_invalid'));
            manualForm.setData('attachment', null);
            e.target.value = '';
            return;
        }

        if (file.type === 'application/pdf') {
            manualForm.setData('attachment', file);
            setFileInfo(`${file.name} (${formatByteSize(file.size)})`);
            return;
        }

        setCompressing(true);
        try {
            const compressed = await compressImageBeforeUpload(file, 'doc');
            manualForm.setData('attachment', compressed.file);
            setFileInfo(
                `${compressed.file.name} (${formatByteSize(compressed.originalBytes)} -> ${formatByteSize(compressed.compressedBytes)})`,
            );
        } catch {
            setFileError(t('vendor_portal.attachment_invalid'));
            manualForm.setData('attachment', null);
        } finally {
            setCompressing(false);
        }
    };

    const handleManualSubmit = (e: FormEvent): void => {
        e.preventDefault();
        if (!selectedPoUlid) {
            return;
        }
        manualForm.post(`/purchase-orders/${selectedPoUlid}/invoices/manual`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setManualOpen(false);
                manualForm.reset('inv_no', 'due_dt', 'attachment');
                setFileInfo(null);
                setFileError(null);
            },
        });
    };

    return (
        <>
            <Head title={t('invoices.title')} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={t('invoices.title')}
                    subtitle={t('invoices.subtitle')}
                    actions={
                        canManageFinance && activePos.length > 0 ? (
                            <FormDialog
                                open={manualOpen}
                                onOpenChange={setManualOpen}
                                title={t('invoices.record_manual_title')}
                                description={t('invoices.record_manual_desc')}
                                action={`/purchase-orders/${selectedPoUlid}/invoices/manual`}
                                onSubmit={handleManualSubmit}
                                processing={
                                    manualForm.processing || compressing
                                }
                                submitLabel={t('invoices.record_manual_action')}
                                contentClassName="sm:max-w-2xl"
                                trigger={
                                    <Button
                                        type="button"
                                        className="min-h-11 cursor-pointer gap-1.5"
                                    >
                                        <FilePlus2
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        {t('invoices.record_manual_action')}
                                    </Button>
                                }
                            >
                                <FormField
                                    id="manual-po"
                                    label={t('invoices.select_po')}
                                >
                                    <select
                                        id="manual-po"
                                        value={selectedPoUlid}
                                        onChange={(e) =>
                                            handlePoSelect(e.target.value)
                                        }
                                        className="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
                                    >
                                        {activePos.map((po) => (
                                            <option
                                                key={po.ulid}
                                                value={po.ulid}
                                            >
                                                {po.po_no} · {po.vendor}
                                            </option>
                                        ))}
                                    </select>
                                </FormField>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                    <FormField
                                        id="manual-inv-no"
                                        name="inv_no"
                                        label={t('invoices.inv_no')}
                                        value={manualForm.data.inv_no}
                                        onChange={(e) =>
                                            manualForm.setData(
                                                'inv_no',
                                                e.target.value,
                                            )
                                        }
                                        error={manualForm.errors.inv_no}
                                    />
                                    <FormField
                                        id="manual-inv-dt"
                                        name="inv_dt"
                                        type="date"
                                        label={t('invoices.inv_dt')}
                                        value={manualForm.data.inv_dt}
                                        onChange={(e) =>
                                            manualForm.setData(
                                                'inv_dt',
                                                e.target.value,
                                            )
                                        }
                                        error={manualForm.errors.inv_dt}
                                    />
                                    <FormField
                                        id="manual-due-dt"
                                        name="due_dt"
                                        type="date"
                                        label={t('invoices.due_dt')}
                                        value={manualForm.data.due_dt}
                                        onChange={(e) =>
                                            manualForm.setData(
                                                'due_dt',
                                                e.target.value,
                                            )
                                        }
                                        error={manualForm.errors.due_dt}
                                    />
                                </div>

                                <div className="space-y-2 rounded-md border border-border p-3">
                                    {manualForm.data.items.map(
                                        (line, index) => (
                                            <div
                                                key={line.po_item_id}
                                                className="grid grid-cols-1 items-center gap-2 border-b border-border pb-2 last:border-b-0 last:pb-0 sm:grid-cols-12"
                                            >
                                                <div className="sm:col-span-6">
                                                    <p className="text-sm font-medium">
                                                        {line.item_name}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {line.unit}
                                                    </p>
                                                </div>
                                                <div className="sm:col-span-3">
                                                    <input
                                                        type="text"
                                                        inputMode="decimal"
                                                        aria-label={`Qty ${line.item_name}`}
                                                        value={line.qty_bill}
                                                        onChange={(e) => {
                                                            const next = [
                                                                ...manualForm
                                                                    .data.items,
                                                            ];
                                                            next[index] = {
                                                                ...line,
                                                                qty_bill:
                                                                    e.target
                                                                        .value,
                                                            };
                                                            manualForm.setData(
                                                                'items',
                                                                next,
                                                            );
                                                        }}
                                                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-right text-sm tabular-nums"
                                                    />
                                                </div>
                                                <div className="sm:col-span-3">
                                                    <input
                                                        type="text"
                                                        inputMode="decimal"
                                                        aria-label={`Harga ${line.item_name}`}
                                                        value={line.unit_price}
                                                        onChange={(e) => {
                                                            const next = [
                                                                ...manualForm
                                                                    .data.items,
                                                            ];
                                                            next[index] = {
                                                                ...line,
                                                                unit_price:
                                                                    e.target
                                                                        .value,
                                                            };
                                                            manualForm.setData(
                                                                'items',
                                                                next,
                                                            );
                                                        }}
                                                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-right text-sm tabular-nums"
                                                    />
                                                </div>
                                            </div>
                                        ),
                                    )}
                                </div>

                                <FormField
                                    id="manual-attachment"
                                    label={t('vendor_portal.attachment_label')}
                                    error={
                                        fileError ??
                                        manualForm.errors.attachment
                                    }
                                >
                                    <input
                                        id="manual-attachment"
                                        type="file"
                                        accept=".pdf,image/jpeg,image/png,image/webp"
                                        onChange={handleManualFileChange}
                                        className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-input file:bg-background file:px-3 file:py-2 file:text-xs file:font-medium"
                                    />
                                    {compressing && (
                                        <p className="text-xs text-muted-foreground">
                                            {t(
                                                'vendor_portal.attachment_compressing',
                                            )}
                                        </p>
                                    )}
                                    {fileInfo && (
                                        <p className="text-xs text-muted-foreground tabular-nums">
                                            {fileInfo}
                                        </p>
                                    )}
                                </FormField>
                            </FormDialog>
                        ) : undefined
                    }
                />

                <search>
                    <form
                        onSubmit={handleFilterSubmit}
                        className="flex flex-col gap-3 sm:flex-row sm:items-center"
                    >
                        <div className="relative flex-1">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder={t('invoices.search_placeholder')}
                                className="h-11 w-full rounded-md border border-input bg-background pr-3 pl-9 text-sm"
                            />
                        </div>
                        <select
                            aria-label={t('invoices.match_status')}
                            value={matchFilter}
                            onChange={(e) => setMatchFilter(e.target.value)}
                            className="h-11 rounded-md border border-input bg-background px-3 text-sm"
                        >
                            <option value="all">
                                {t('invoices.filter_all_match')}
                            </option>
                            <option value="pending">
                                {t('status.pending')}
                            </option>
                            <option value="matched">
                                {t('status.matched')}
                            </option>
                            <option value="variance_detected">
                                {t('status.variance_detected')}
                            </option>
                            <option value="override_approved">
                                {t('status.override_approved')}
                            </option>
                        </select>
                        <select
                            aria-label={t('invoices.payment_status')}
                            value={payFilter}
                            onChange={(e) => setPayFilter(e.target.value)}
                            className="h-11 rounded-md border border-input bg-background px-3 text-sm"
                        >
                            <option value="all">
                                {t('invoices.filter_all_pay')}
                            </option>
                            <option value="unpaid">{t('status.unpaid')}</option>
                            <option value="scheduled">
                                {t('status.scheduled')}
                            </option>
                            <option value="paid">{t('status.paid')}</option>
                        </select>
                        <Button
                            type="submit"
                            variant="secondary"
                            className="min-h-11 cursor-pointer"
                        >
                            Filter
                        </Button>
                    </form>
                </search>

                <Card>
                    <CardContent className="p-0">
                        {invoices.length === 0 ? (
                            <div className="p-6">
                                <EmptyState message={t('invoices.empty')} />
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground uppercase">
                                        <tr>
                                            <th className="px-4 py-3 font-medium">
                                                {t('invoices.inv_no')}
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                {t('po.number')}
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                {t('po.vendor')}
                                            </th>
                                            <th className="px-4 py-3 text-right font-medium">
                                                {t('po.total')}
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                {t('invoices.match_status')}
                                            </th>
                                            <th className="px-4 py-3 font-medium">
                                                {t('invoices.payment_status')}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {invoices.map((inv) => (
                                            <tr
                                                key={inv.ulid}
                                                className="hover:bg-muted/30"
                                            >
                                                <td className="px-4 py-3">
                                                    <Link
                                                        href={`/invoices/${inv.ulid}`}
                                                        className="font-mono text-xs font-semibold text-primary hover:underline"
                                                    >
                                                        {inv.inv_no}
                                                    </Link>
                                                    <p className="text-xs text-muted-foreground tabular-nums">
                                                        {inv.inv_dt}
                                                        {inv.due_dt
                                                            ? ` · Due ${inv.due_dt}`
                                                            : ''}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3 font-mono text-xs">
                                                    <Link
                                                        href={`/purchase-orders/${inv.po_ulid}`}
                                                        className="hover:underline"
                                                    >
                                                        {inv.po_no}
                                                    </Link>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <p className="font-medium">
                                                        {inv.vendor}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {inv.src_type ===
                                                        'manual_finance'
                                                            ? t(
                                                                  'invoices.source_manual',
                                                              )
                                                            : t(
                                                                  'invoices.source_vendor',
                                                              )}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3 text-right font-semibold whitespace-nowrap tabular-nums">
                                                    {formatCurrency(
                                                        inv.total_amt,
                                                        inv.currency,
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <StatusBadge
                                                        value={inv.match_stat}
                                                    />
                                                </td>
                                                <td className="px-4 py-3">
                                                    <StatusBadge
                                                        value={inv.pay_stat}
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
            </div>
        </>
    );
}

InvoicesIndex.layout = {
    breadcrumbs: [{ title: 'Invoices & 3-Way Match', href: '/invoices' }],
};
