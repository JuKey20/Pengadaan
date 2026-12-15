import { Head, Link, useForm } from '@inertiajs/react';
import { CheckCircle2, FileText, PackageCheck } from 'lucide-react';
import type { ChangeEvent, FormEvent } from 'react';
import { useState } from 'react';
import { EmptyState } from '@/components/pengadaan/empty-state';
import { FormDialog } from '@/components/pengadaan/form-dialog';
import { FormField } from '@/components/pengadaan/form-field';
import { PageHeader } from '@/components/pengadaan/page-header';
import { StatusBadge } from '@/components/pengadaan/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';
import {
    compressImageBeforeUpload,
    formatByteSize,
    validateUploadBatch,
} from '@/lib/image-compressor';

type ReceivablePo = {
    ulid: string;
    po_no: string;
    buy_type: 'goods' | 'service';
    status: string;
    vendor: string;
    department: string;
    v_eta_dt: string | null;
    items: Array<{
        id: number;
        item_name: string;
        unit: string;
        qty_ord: number;
        qty_rcv: number;
        remaining: number;
    }>;
};

type GrnRow = {
    ulid: string;
    grn_no: string;
    po_ulid: string;
    po_no: string;
    vendor: string;
    receiver: string;
    rcv_at: string;
    sj_no: string | null;
    notes: string | null;
    file_url: string | null;
    items: Array<{
        id: number;
        item_name: string;
        unit: string;
        qty_rcv: number;
        cond_note: string | null;
    }>;
};

type GoodsReceiptsIndexProps = {
    receivableOrders: ReceivablePo[];
    receipts: GrnRow[];
};

type GrnLineDraft = {
    po_item_id: number;
    qty_rcv: string;
    cond_note: string;
};

export default function GoodsReceiptsIndex({
    receivableOrders,
    receipts,
}: GoodsReceiptsIndexProps) {
    const { t } = useTranslation();
    const today = new Date().toISOString().slice(0, 10);

    const [selectedGrnPo, setSelectedGrnPo] = useState<ReceivablePo | null>(
        null,
    );
    const [selectedServicePo, setSelectedServicePo] =
        useState<ReceivablePo | null>(null);
    const [compressing, setCompressing] = useState(false);
    const [fileInfo, setFileInfo] = useState<string | null>(null);
    const [fileError, setFileError] = useState<string | null>(null);

    const grnForm = useForm<{
        sj_no: string;
        rcv_at: string;
        notes: string;
        attachment: File | null;
        items: GrnLineDraft[];
    }>({
        sj_no: '',
        rcv_at: today,
        notes: '',
        attachment: null,
        items: [],
    });

    const serviceForm = useForm({
        note: '',
    });

    const openGrnDialog = (po: ReceivablePo): void => {
        setSelectedGrnPo(po);
        setFileInfo(null);
        setFileError(null);
        grnForm.setData({
            sj_no: '',
            rcv_at: today,
            notes: '',
            attachment: null,
            items: po.items.map((item) => ({
                po_item_id: item.id,
                qty_rcv: String(item.remaining),
                cond_note: '',
            })),
        });
    };

    const handleFileChange = async (
        e: ChangeEvent<HTMLInputElement>,
    ): Promise<void> => {
        const file = e.target.files?.[0];
        setFileInfo(null);
        setFileError(null);

        if (!file) {
            grnForm.setData('attachment', null);
            return;
        }

        const validationError = validateUploadBatch([file], { allowPdf: true });
        if (validationError !== null) {
            setFileError(t('grn.attachment_invalid'));
            grnForm.setData('attachment', null);
            e.target.value = '';
            return;
        }

        if (file.type === 'application/pdf') {
            grnForm.setData('attachment', file);
            setFileInfo(`${file.name} (${formatByteSize(file.size)})`);
            return;
        }

        setCompressing(true);
        try {
            const compressed = await compressImageBeforeUpload(file, 'doc');
            grnForm.setData('attachment', compressed.file);
            setFileInfo(
                `${compressed.file.name} (${formatByteSize(compressed.originalBytes)} -> ${formatByteSize(compressed.compressedBytes)})`,
            );
        } catch {
            setFileError(t('grn.attachment_invalid'));
            grnForm.setData('attachment', null);
        } finally {
            setCompressing(false);
        }
    };

    const handleGrnSubmit = (e: FormEvent): void => {
        e.preventDefault();
        if (!selectedGrnPo) {
            return;
        }
        grnForm.post(`/purchase-orders/${selectedGrnPo.ulid}/grns`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setSelectedGrnPo(null);
                setFileInfo(null);
                setFileError(null);
            },
        });
    };

    const handleServiceSubmit = (e: FormEvent): void => {
        e.preventDefault();
        if (!selectedServicePo) {
            return;
        }
        serviceForm.post(
            `/purchase-orders/${selectedServicePo.ulid}/confirm-service`,
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSelectedServicePo(null);
                    serviceForm.reset();
                },
            },
        );
    };

    return (
        <>
            <Head title={t('grn.title')} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={t('grn.title')}
                    subtitle={t('grn.subtitle')}
                />

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            {t('grn.receivable_heading')} (
                            {receivableOrders.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {receivableOrders.length === 0 ? (
                            <EmptyState message={t('grn.receivable_empty')} />
                        ) : (
                            <div className="space-y-3">
                                {receivableOrders.map((po) => (
                                    <div
                                        key={po.ulid}
                                        className="flex flex-col justify-between gap-3 rounded-md border border-border p-4 sm:flex-row sm:items-center"
                                    >
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Link
                                                    href={`/purchase-orders/${po.ulid}`}
                                                    className="font-mono text-sm font-semibold text-primary hover:underline"
                                                >
                                                    {po.po_no}
                                                </Link>
                                                <StatusBadge
                                                    value={po.buy_type}
                                                    namespace="catalog"
                                                />
                                                <StatusBadge
                                                    value={po.status}
                                                />
                                            </div>
                                            <p className="text-sm font-medium">
                                                {po.vendor}
                                            </p>
                                            <p className="text-xs text-muted-foreground tabular-nums">
                                                {po.department}
                                                {po.v_eta_dt
                                                    ? ` · ETA ${po.v_eta_dt}`
                                                    : ''}
                                            </p>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            {po.buy_type === 'goods' ? (
                                                <Button
                                                    type="button"
                                                    onClick={() =>
                                                        openGrnDialog(po)
                                                    }
                                                    className="min-h-11 cursor-pointer gap-1.5"
                                                >
                                                    <PackageCheck
                                                        className="size-4"
                                                        aria-hidden="true"
                                                    />
                                                    {t('grn.record_action')}
                                                </Button>
                                            ) : (
                                                <Button
                                                    type="button"
                                                    onClick={() => {
                                                        serviceForm.reset();
                                                        setSelectedServicePo(
                                                            po,
                                                        );
                                                    }}
                                                    className="min-h-11 cursor-pointer gap-1.5"
                                                >
                                                    <CheckCircle2
                                                        className="size-4"
                                                        aria-hidden="true"
                                                    />
                                                    {t(
                                                        'grn.confirm_service_action',
                                                    )}
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            {t('grn.history_heading')} ({receipts.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {receipts.length === 0 ? (
                            <EmptyState message={t('grn.history_empty')} />
                        ) : (
                            <div className="overflow-x-auto rounded-md border border-border">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground uppercase">
                                        <tr>
                                            <th className="px-3 py-2.5 font-medium">
                                                {t('grn.grn_no')}
                                            </th>
                                            <th className="px-3 py-2.5 font-medium">
                                                {t('po.number')}
                                            </th>
                                            <th className="px-3 py-2.5 font-medium">
                                                {t('po.vendor')}
                                            </th>
                                            <th className="px-3 py-2.5 font-medium">
                                                {t('grn.rcv_date_label')}
                                            </th>
                                            <th className="px-3 py-2.5 font-medium">
                                                {t('grn.received_by')}
                                            </th>
                                            <th className="px-3 py-2.5 text-right font-medium">
                                                {t('common.actions')}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {receipts.map((grn) => (
                                            <tr key={grn.ulid}>
                                                <td className="px-3 py-2.5">
                                                    <p className="font-mono text-xs font-semibold">
                                                        {grn.grn_no}
                                                    </p>
                                                    {grn.sj_no && (
                                                        <p className="text-xs text-muted-foreground">
                                                            SJ: {grn.sj_no}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="px-3 py-2.5 font-mono text-xs">
                                                    <Link
                                                        href={`/purchase-orders/${grn.po_ulid}`}
                                                        className="text-primary hover:underline"
                                                    >
                                                        {grn.po_no}
                                                    </Link>
                                                </td>
                                                <td className="px-3 py-2.5">
                                                    {grn.vendor}
                                                </td>
                                                <td className="px-3 py-2.5 whitespace-nowrap tabular-nums">
                                                    {grn.rcv_at}
                                                </td>
                                                <td className="px-3 py-2.5">
                                                    {grn.receiver}
                                                </td>
                                                <td className="px-3 py-2.5 text-right">
                                                    {grn.file_url ? (
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            asChild
                                                            className="min-h-10 cursor-pointer gap-1.5"
                                                        >
                                                            <a
                                                                href={
                                                                    grn.file_url
                                                                }
                                                                target="_blank"
                                                                rel="noreferrer"
                                                            >
                                                                <FileText
                                                                    className="size-4"
                                                                    aria-hidden="true"
                                                                />
                                                                {t(
                                                                    'grn.view_surat_jalan',
                                                                )}
                                                            </a>
                                                        </Button>
                                                    ) : (
                                                        <span className="text-xs text-muted-foreground">
                                                            -
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {selectedGrnPo && (
                    <FormDialog
                        open={selectedGrnPo !== null}
                        onOpenChange={(open) => {
                            if (!open) {
                                setSelectedGrnPo(null);
                            }
                        }}
                        trigger={<span className="hidden" />}
                        title={`${t('grn.record_title')} · ${selectedGrnPo.po_no}`}
                        description={t('grn.record_desc')}
                        action={`/purchase-orders/${selectedGrnPo.ulid}/grns`}
                        onSubmit={handleGrnSubmit}
                        processing={grnForm.processing || compressing}
                        submitLabel={t('grn.record_action')}
                        contentClassName="sm:max-w-2xl"
                    >
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <FormField
                                id="grn-sj-no"
                                name="sj_no"
                                label={t('grn.sj_no_label')}
                                placeholder={t('grn.sj_no_placeholder')}
                                value={grnForm.data.sj_no}
                                onChange={(e) =>
                                    grnForm.setData('sj_no', e.target.value)
                                }
                                error={grnForm.errors.sj_no}
                            />
                            <FormField
                                id="grn-rcv-at"
                                name="rcv_at"
                                type="date"
                                label={t('grn.rcv_date_label')}
                                value={grnForm.data.rcv_at}
                                onChange={(e) =>
                                    grnForm.setData('rcv_at', e.target.value)
                                }
                                error={grnForm.errors.rcv_at}
                            />
                        </div>

                        <div className="space-y-2 rounded-md border border-border p-3">
                            {selectedGrnPo.items.map((item, index) => {
                                const line = grnForm.data.items[index];

                                return (
                                    <div
                                        key={item.id}
                                        className="grid grid-cols-1 items-center gap-2 border-b border-border pb-2 last:border-b-0 last:pb-0 sm:grid-cols-12"
                                    >
                                        <div className="sm:col-span-5">
                                            <p className="text-sm font-medium">
                                                {item.item_name}
                                            </p>
                                            <p className="text-xs text-muted-foreground tabular-nums">
                                                {t('grn.qty_ordered')}:{' '}
                                                {item.qty_ord} {item.unit} ·{' '}
                                                {t('grn.qty_remaining')}:{' '}
                                                {item.remaining}
                                            </p>
                                        </div>
                                        <div className="sm:col-span-3">
                                            <input
                                                type="text"
                                                inputMode="decimal"
                                                aria-label={`${t('grn.qty_receive_now')} ${item.item_name}`}
                                                disabled={item.remaining <= 0}
                                                value={line?.qty_rcv ?? '0'}
                                                onChange={(e) => {
                                                    const next = [
                                                        ...grnForm.data.items,
                                                    ];
                                                    next[index] = {
                                                        po_item_id: item.id,
                                                        qty_rcv: e.target.value,
                                                        cond_note:
                                                            next[index]
                                                                ?.cond_note ??
                                                            '',
                                                    };
                                                    grnForm.setData(
                                                        'items',
                                                        next,
                                                    );
                                                }}
                                                className="h-10 w-full rounded-md border border-input bg-background px-3 text-right text-sm tabular-nums"
                                            />
                                        </div>
                                        <div className="sm:col-span-4">
                                            <input
                                                type="text"
                                                placeholder={t(
                                                    'grn.condition_note',
                                                )}
                                                value={line?.cond_note ?? ''}
                                                onChange={(e) => {
                                                    const next = [
                                                        ...grnForm.data.items,
                                                    ];
                                                    next[index] = {
                                                        po_item_id: item.id,
                                                        qty_rcv:
                                                            next[index]
                                                                ?.qty_rcv ??
                                                            '0',
                                                        cond_note:
                                                            e.target.value,
                                                    };
                                                    grnForm.setData(
                                                        'items',
                                                        next,
                                                    );
                                                }}
                                                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <FormField
                            id="grn-attachment"
                            label={t('grn.attachment_label')}
                            error={fileError ?? grnForm.errors.attachment}
                        >
                            <input
                                id="grn-attachment"
                                type="file"
                                accept=".pdf,image/jpeg,image/png,image/webp"
                                onChange={handleFileChange}
                                className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-input file:bg-background file:px-3 file:py-2 file:text-xs file:font-medium"
                            />
                            {compressing && (
                                <p className="text-xs text-muted-foreground">
                                    {t('grn.attachment_compressing')}
                                </p>
                            )}
                            {fileInfo && (
                                <p className="text-xs text-muted-foreground tabular-nums">
                                    {fileInfo}
                                </p>
                            )}
                        </FormField>

                        <FormField
                            id="grn-notes"
                            label={t('grn.notes_label')}
                            error={grnForm.errors.notes}
                        >
                            <textarea
                                id="grn-notes"
                                rows={2}
                                aria-invalid={
                                    grnForm.errors.notes ? 'true' : 'false'
                                }
                                value={grnForm.data.notes}
                                onChange={(e) =>
                                    grnForm.setData('notes', e.target.value)
                                }
                                placeholder={t('grn.notes_placeholder')}
                                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                            />
                        </FormField>
                    </FormDialog>
                )}

                {selectedServicePo && (
                    <FormDialog
                        open={selectedServicePo !== null}
                        onOpenChange={(open) => {
                            if (!open) {
                                setSelectedServicePo(null);
                            }
                        }}
                        trigger={<span className="hidden" />}
                        title={`${t('grn.confirm_service_title')} · ${selectedServicePo.po_no}`}
                        description={t('grn.confirm_service_desc')}
                        action={`/purchase-orders/${selectedServicePo.ulid}/confirm-service`}
                        onSubmit={handleServiceSubmit}
                        processing={serviceForm.processing}
                        submitLabel={t('grn.confirm_service_action')}
                    >
                        <FormField
                            id="svc-note"
                            label={t('grn.service_note_label')}
                            error={serviceForm.errors.note}
                        >
                            <textarea
                                id="svc-note"
                                rows={3}
                                aria-invalid={
                                    serviceForm.errors.note ? 'true' : 'false'
                                }
                                value={serviceForm.data.note}
                                onChange={(e) =>
                                    serviceForm.setData('note', e.target.value)
                                }
                                placeholder={t('grn.service_note_placeholder')}
                                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                            />
                        </FormField>
                    </FormDialog>
                )}
            </div>
        </>
    );
}

GoodsReceiptsIndex.layout = {
    breadcrumbs: [{ title: 'Goods Receipts (GRN)', href: '/goods-receipts' }],
};
