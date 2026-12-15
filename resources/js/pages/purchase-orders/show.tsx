import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    CheckCircle2,
    Copy,
    Download,
    ExternalLink,
    FileText,
    PackageCheck,
    Send,
} from 'lucide-react';
import type { ChangeEvent, FormEvent } from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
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

type PoShowProps = {
    purchaseOrder: {
        ulid: string;
        po_no: string;
        buy_type: 'goods' | 'service';
        currency: string;
        subtotal: number;
        tax_pct: number;
        tax_amt: number;
        total_amt: number;
        pay_days: number;
        ship_addr: string;
        notes: string;
        status: string;
        sent_at: string | null;
        v_conf_at: string | null;
        v_eta_dt: string | null;
        v_note: string | null;
        svc_ok_at: string | null;
        svc_ok_by: string | null;
        svc_note: string | null;
        created_at: string | null;
        department: { code: string; name: string } | null;
        vendor: {
            name: string;
            pic_name: string | null;
            email: string | null;
            wa_phone: string | null;
            tax_id: string | null;
        } | null;
        pr: { ulid: string; pr_no: string; title: string } | null;
        issued_by: string | null;
        items: Array<{
            id: number;
            item_name: string;
            desc: string | null;
            unit: string;
            qty_ord: number;
            qty_rcv: number;
            unit_price: number;
            line_total: number;
        }>;
        goods_receipts: Array<{
            ulid: string;
            grn_no: string;
            rcv_at: string;
            receiver: string;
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
        }>;
        invoices: Array<{
            ulid: string;
            inv_no: string;
            inv_dt: string;
            due_dt: string | null;
            currency: string;
            total_amt: number;
            match_stat: string;
            pay_stat: string;
            file_url: string | null;
        }>;
    };
    pdfUrl: string;
    devVendorUrl: string | null;
    canShowDevVendorLink: boolean;
    abilities: {
        can_send: boolean;
        can_cancel: boolean;
        can_record_grn: boolean;
        can_confirm_service: boolean;
    };
};

type GrnLineInput = {
    po_item_id: number;
    qty_rcv: string;
    cond_note: string;
};

export default function PurchaseOrderShow({
    purchaseOrder,
    pdfUrl,
    devVendorUrl,
    canShowDevVendorLink,
    abilities,
}: PoShowProps) {
    const { t, formatCurrency } = useTranslation();
    const [sendOpen, setSendOpen] = useState(false);
    const [grnOpen, setGrnOpen] = useState(false);
    const [svcOpen, setSvcOpen] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const [compressingFile, setCompressingFile] = useState(false);
    const [fileInfo, setFileInfo] = useState<string | null>(null);
    const [fileError, setFileError] = useState<string | null>(null);

    const today = new Date().toISOString().slice(0, 10);

    const sendForm = useForm({
        pay_days: String(purchaseOrder.pay_days),
        ship_addr: purchaseOrder.ship_addr,
        notes: purchaseOrder.notes,
    });

    const grnForm = useForm<{
        sj_no: string;
        rcv_at: string;
        notes: string;
        attachment: File | null;
        items: GrnLineInput[];
    }>({
        sj_no: '',
        rcv_at: today,
        notes: '',
        attachment: null,
        items: purchaseOrder.items.map((item) => ({
            po_item_id: item.id,
            qty_rcv: String(
                Math.max(0, Number((item.qty_ord - item.qty_rcv).toFixed(4))),
            ),
            cond_note: '',
        })),
    });

    const serviceForm = useForm({
        note: '',
    });

    const handleSendSubmit = (e: FormEvent): void => {
        e.preventDefault();
        sendForm.post(`/purchase-orders/${purchaseOrder.ulid}/send`, {
            preserveScroll: true,
            onSuccess: () => setSendOpen(false),
        });
    };

    const handleGrnFileChange = async (
        e: ChangeEvent<HTMLInputElement>,
    ): Promise<void> => {
        const file = e.target.files?.[0];
        setFileError(null);
        setFileInfo(null);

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

        setCompressingFile(true);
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
            setCompressingFile(false);
        }
    };

    const handleGrnSubmit = (e: FormEvent): void => {
        e.preventDefault();
        grnForm.post(`/purchase-orders/${purchaseOrder.ulid}/grns`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setGrnOpen(false);
                setFileInfo(null);
                setFileError(null);
            },
        });
    };

    const handleServiceSubmit = (e: FormEvent): void => {
        e.preventDefault();
        serviceForm.post(
            `/purchase-orders/${purchaseOrder.ulid}/confirm-service`,
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSvcOpen(false);
                    serviceForm.reset();
                },
            },
        );
    };

    const handleCopyDevLink = async (): Promise<void> => {
        if (!devVendorUrl) {
            return;
        }
        try {
            await navigator.clipboard.writeText(devVendorUrl);
            toast.success(t('po.vendor_link_copied'));
        } catch {
            toast.error('Clipboard unavailable');
        }
    };

    return (
        <>
            <Head
                title={`${purchaseOrder.po_no} · ${purchaseOrder.vendor?.name ?? 'PO'}`}
            />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={purchaseOrder.po_no}
                    subtitle={
                        purchaseOrder.vendor
                            ? `${purchaseOrder.vendor.name} · NET ${purchaseOrder.pay_days}`
                            : undefined
                    }
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                variant="outline"
                                asChild
                                className="min-h-11 cursor-pointer"
                            >
                                <Link href="/purchase-orders">
                                    <ArrowLeft
                                        className="mr-1.5 size-4"
                                        aria-hidden="true"
                                    />
                                    {t('po.back_to_list')}
                                </Link>
                            </Button>

                            <Button
                                variant="outline"
                                asChild
                                className="min-h-11 cursor-pointer gap-1.5"
                            >
                                <a
                                    href={pdfUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    <Download
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    {t('po.download_pdf')}
                                </a>
                            </Button>

                            {abilities.can_record_grn && (
                                <FormDialog
                                    open={grnOpen}
                                    onOpenChange={setGrnOpen}
                                    title={t('grn.record_title')}
                                    description={t('grn.record_desc')}
                                    action={`/purchase-orders/${purchaseOrder.ulid}/grns`}
                                    onSubmit={handleGrnSubmit}
                                    processing={
                                        grnForm.processing || compressingFile
                                    }
                                    submitLabel={t('grn.record_action')}
                                    contentClassName="sm:max-w-2xl"
                                    trigger={
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            className="min-h-11 cursor-pointer gap-1.5"
                                        >
                                            <PackageCheck
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            {t('grn.record_action')}
                                        </Button>
                                    }
                                >
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <FormField
                                            id="po-grn-sj"
                                            name="sj_no"
                                            label={t('grn.sj_no_label')}
                                            placeholder={t(
                                                'grn.sj_no_placeholder',
                                            )}
                                            value={grnForm.data.sj_no}
                                            onChange={(e) =>
                                                grnForm.setData(
                                                    'sj_no',
                                                    e.target.value,
                                                )
                                            }
                                            error={grnForm.errors.sj_no}
                                        />
                                        <FormField
                                            id="po-grn-date"
                                            name="rcv_at"
                                            type="date"
                                            label={t('grn.rcv_date_label')}
                                            value={grnForm.data.rcv_at}
                                            onChange={(e) =>
                                                grnForm.setData(
                                                    'rcv_at',
                                                    e.target.value,
                                                )
                                            }
                                            error={grnForm.errors.rcv_at}
                                        />
                                    </div>

                                    <div className="space-y-2 rounded-md border border-border p-3">
                                        {purchaseOrder.items.map(
                                            (item, index) => {
                                                const remaining = Math.max(
                                                    0,
                                                    Number(
                                                        (
                                                            item.qty_ord -
                                                            item.qty_rcv
                                                        ).toFixed(4),
                                                    ),
                                                );
                                                const line =
                                                    grnForm.data.items[index];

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
                                                                {t(
                                                                    'grn.qty_ordered',
                                                                )}
                                                                : {item.qty_ord}{' '}
                                                                {item.unit} ·{' '}
                                                                {t(
                                                                    'grn.qty_remaining',
                                                                )}
                                                                : {remaining}
                                                            </p>
                                                        </div>
                                                        <div className="sm:col-span-3">
                                                            <label
                                                                htmlFor={`po-grn-qty-${item.id}`}
                                                                className="sr-only"
                                                            >
                                                                {t(
                                                                    'grn.qty_receive_now',
                                                                )}
                                                            </label>
                                                            <input
                                                                id={`po-grn-qty-${item.id}`}
                                                                type="text"
                                                                inputMode="decimal"
                                                                value={
                                                                    line?.qty_rcv ??
                                                                    '0'
                                                                }
                                                                disabled={
                                                                    remaining <=
                                                                    0
                                                                }
                                                                onChange={(
                                                                    e,
                                                                ) => {
                                                                    const next =
                                                                        [
                                                                            ...grnForm
                                                                                .data
                                                                                .items,
                                                                        ];
                                                                    next[
                                                                        index
                                                                    ] = {
                                                                        po_item_id:
                                                                            item.id,
                                                                        qty_rcv:
                                                                            e
                                                                                .target
                                                                                .value,
                                                                        cond_note:
                                                                            next[
                                                                                index
                                                                            ]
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
                                                                value={
                                                                    line?.cond_note ??
                                                                    ''
                                                                }
                                                                onChange={(
                                                                    e,
                                                                ) => {
                                                                    const next =
                                                                        [
                                                                            ...grnForm
                                                                                .data
                                                                                .items,
                                                                        ];
                                                                    next[
                                                                        index
                                                                    ] = {
                                                                        po_item_id:
                                                                            item.id,
                                                                        qty_rcv:
                                                                            next[
                                                                                index
                                                                            ]
                                                                                ?.qty_rcv ??
                                                                            '0',
                                                                        cond_note:
                                                                            e
                                                                                .target
                                                                                .value,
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
                                            },
                                        )}
                                    </div>

                                    <FormField
                                        id="po-grn-file"
                                        label={t('grn.attachment_label')}
                                        error={
                                            fileError ??
                                            grnForm.errors.attachment
                                        }
                                    >
                                        <input
                                            id="po-grn-file"
                                            type="file"
                                            accept=".pdf,image/jpeg,image/png,image/webp"
                                            onChange={handleGrnFileChange}
                                            className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-input file:bg-background file:px-3 file:py-2 file:text-xs file:font-medium"
                                        />
                                        {compressingFile && (
                                            <p className="text-xs text-muted-foreground">
                                                {t(
                                                    'grn.attachment_compressing',
                                                )}
                                            </p>
                                        )}
                                        {fileInfo && (
                                            <p className="text-xs text-muted-foreground tabular-nums">
                                                {fileInfo}
                                            </p>
                                        )}
                                    </FormField>

                                    <FormField
                                        id="po-grn-notes"
                                        label={t('grn.notes_label')}
                                        error={grnForm.errors.notes}
                                    >
                                        <textarea
                                            id="po-grn-notes"
                                            rows={2}
                                            aria-invalid={
                                                grnForm.errors.notes
                                                    ? 'true'
                                                    : 'false'
                                            }
                                            value={grnForm.data.notes}
                                            onChange={(e) =>
                                                grnForm.setData(
                                                    'notes',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={t(
                                                'grn.notes_placeholder',
                                            )}
                                            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                                        />
                                    </FormField>
                                </FormDialog>
                            )}

                            {abilities.can_confirm_service && (
                                <FormDialog
                                    open={svcOpen}
                                    onOpenChange={setSvcOpen}
                                    title={t('grn.confirm_service_title')}
                                    description={t('grn.confirm_service_desc')}
                                    action={`/purchase-orders/${purchaseOrder.ulid}/confirm-service`}
                                    onSubmit={handleServiceSubmit}
                                    processing={serviceForm.processing}
                                    submitLabel={t(
                                        'grn.confirm_service_action',
                                    )}
                                    trigger={
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            className="min-h-11 cursor-pointer gap-1.5"
                                        >
                                            <CheckCircle2
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            {t('grn.confirm_service_action')}
                                        </Button>
                                    }
                                >
                                    <FormField
                                        id="po-svc-note"
                                        label={t('grn.service_note_label')}
                                        error={serviceForm.errors.note}
                                    >
                                        <textarea
                                            id="po-svc-note"
                                            rows={3}
                                            aria-invalid={
                                                serviceForm.errors.note
                                                    ? 'true'
                                                    : 'false'
                                            }
                                            value={serviceForm.data.note}
                                            onChange={(e) =>
                                                serviceForm.setData(
                                                    'note',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={t(
                                                'grn.service_note_placeholder',
                                            )}
                                            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                                        />
                                    </FormField>
                                </FormDialog>
                            )}

                            {abilities.can_send && (
                                <FormDialog
                                    open={sendOpen}
                                    onOpenChange={setSendOpen}
                                    title={t('po.send_dialog_title')}
                                    description={t('po.send_dialog_desc')}
                                    action={`/purchase-orders/${purchaseOrder.ulid}/send`}
                                    onSubmit={handleSendSubmit}
                                    processing={sendForm.processing}
                                    submitLabel={
                                        purchaseOrder.sent_at
                                            ? t('po.resend_to_vendor')
                                            : t('po.send_to_vendor')
                                    }
                                    trigger={
                                        <Button
                                            type="button"
                                            className="min-h-11 cursor-pointer gap-1.5"
                                        >
                                            <Send
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            {purchaseOrder.sent_at
                                                ? t('po.resend_to_vendor')
                                                : t('po.send_to_vendor')}
                                        </Button>
                                    }
                                >
                                    <FormField
                                        id="send-pay-days"
                                        name="pay_days"
                                        type="text"
                                        inputMode="numeric"
                                        label={t('po.pay_days')}
                                        value={sendForm.data.pay_days}
                                        onChange={(e) =>
                                            sendForm.setData(
                                                'pay_days',
                                                e.target.value,
                                            )
                                        }
                                        error={sendForm.errors.pay_days}
                                    />
                                    <FormField
                                        id="send-ship-addr"
                                        label={t('po.ship_addr')}
                                        error={sendForm.errors.ship_addr}
                                    >
                                        <textarea
                                            id="send-ship-addr"
                                            name="ship_addr"
                                            rows={2}
                                            aria-invalid={
                                                sendForm.errors.ship_addr
                                                    ? 'true'
                                                    : 'false'
                                            }
                                            value={sendForm.data.ship_addr}
                                            onChange={(e) =>
                                                sendForm.setData(
                                                    'ship_addr',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={t(
                                                'po.ship_addr_placeholder',
                                            )}
                                            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                                        />
                                    </FormField>
                                    <FormField
                                        id="send-notes"
                                        label={t('po.notes')}
                                        error={sendForm.errors.notes}
                                    >
                                        <textarea
                                            id="send-notes"
                                            name="notes"
                                            rows={2}
                                            aria-invalid={
                                                sendForm.errors.notes
                                                    ? 'true'
                                                    : 'false'
                                            }
                                            value={sendForm.data.notes}
                                            onChange={(e) =>
                                                sendForm.setData(
                                                    'notes',
                                                    e.target.value,
                                                )
                                            }
                                            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                                        />
                                    </FormField>
                                </FormDialog>
                            )}

                            {abilities.can_cancel && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    disabled={cancelling}
                                    onClick={() => {
                                        setCancelling(true);
                                        router.post(
                                            `/purchase-orders/${purchaseOrder.ulid}/cancel`,
                                            {},
                                            {
                                                preserveScroll: true,
                                                onFinish: () =>
                                                    setCancelling(false),
                                            },
                                        );
                                    }}
                                    className="min-h-11 cursor-pointer text-destructive hover:text-destructive"
                                >
                                    {t('po.cancel_po')}
                                </Button>
                            )}
                        </div>
                    }
                />

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="space-y-6 lg:col-span-8">
                        <Card>
                            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                                <CardTitle className="text-base">
                                    {t('pr.items_heading')}
                                </CardTitle>
                                <div className="flex flex-wrap gap-2">
                                    <StatusBadge
                                        value={purchaseOrder.buy_type}
                                        namespace="catalog"
                                    />
                                    <StatusBadge value={purchaseOrder.status} />
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                                    <div>
                                        <dt className="text-xs text-muted-foreground">
                                            {t('po.vendor')}
                                        </dt>
                                        <dd className="font-medium">
                                            {purchaseOrder.vendor?.name ?? '-'}
                                        </dd>
                                        {purchaseOrder.vendor?.email && (
                                            <dd className="text-xs text-muted-foreground">
                                                {purchaseOrder.vendor.email}
                                            </dd>
                                        )}
                                    </div>
                                    <div>
                                        <dt className="text-xs text-muted-foreground">
                                            {t('po.department')}
                                        </dt>
                                        <dd className="font-medium">
                                            {purchaseOrder.department
                                                ? `${purchaseOrder.department.code} · ${purchaseOrder.department.name}`
                                                : '-'}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs text-muted-foreground">
                                            Ref PR
                                        </dt>
                                        <dd className="font-mono text-xs font-medium">
                                            {purchaseOrder.pr ? (
                                                <Link
                                                    href={`/purchase-requests/${purchaseOrder.pr.ulid}`}
                                                    className="text-primary hover:underline"
                                                >
                                                    {purchaseOrder.pr.pr_no}
                                                </Link>
                                            ) : (
                                                '-'
                                            )}
                                        </dd>
                                    </div>
                                </dl>

                                {purchaseOrder.ship_addr && (
                                    <div className="rounded-md border border-border bg-muted/30 p-3 text-sm">
                                        <p className="text-xs font-medium text-muted-foreground">
                                            {t('po.ship_addr')}
                                        </p>
                                        <p className="mt-1">
                                            {purchaseOrder.ship_addr}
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
                                                {purchaseOrder.buy_type ===
                                                    'goods' && (
                                                    <th className="px-3 py-2.5 text-right font-medium">
                                                        {t(
                                                            'grn.qty_already_received',
                                                        )}
                                                    </th>
                                                )}
                                                <th className="px-3 py-2.5 text-right font-medium">
                                                    {t('pr.unit_price')}
                                                </th>
                                                <th className="px-3 py-2.5 text-right font-medium">
                                                    {t('pr.line_total')}
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {purchaseOrder.items.map((item) => (
                                                <tr key={item.id}>
                                                    <td className="px-3 py-2.5 font-medium">
                                                        {item.item_name}
                                                    </td>
                                                    <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                                                        {item.qty_ord}{' '}
                                                        {item.unit}
                                                    </td>
                                                    {purchaseOrder.buy_type ===
                                                        'goods' && (
                                                        <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                                                            {item.qty_rcv} /{' '}
                                                            {item.qty_ord}{' '}
                                                            {item.unit}
                                                        </td>
                                                    )}
                                                    <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                                                        {formatCurrency(
                                                            item.unit_price,
                                                            purchaseOrder.currency,
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-2.5 text-right font-medium whitespace-nowrap tabular-nums">
                                                        {formatCurrency(
                                                            item.line_total,
                                                            purchaseOrder.currency,
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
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
                                                purchaseOrder.subtotal,
                                                purchaseOrder.currency,
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            {t('pr.tax')} (
                                            {purchaseOrder.tax_pct}%)
                                        </span>
                                        <span>
                                            {formatCurrency(
                                                purchaseOrder.tax_amt,
                                                purchaseOrder.currency,
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
                                        <span>{t('po.total')}</span>
                                        <span>
                                            {formatCurrency(
                                                purchaseOrder.total_amt,
                                                purchaseOrder.currency,
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {purchaseOrder.buy_type === 'goods' ? (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">
                                        {t('grn.po_grn_section')} (
                                        {purchaseOrder.goods_receipts.length})
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {purchaseOrder.goods_receipts.length ===
                                    0 ? (
                                        <p className="text-sm text-muted-foreground">
                                            {t('grn.history_empty')}
                                        </p>
                                    ) : (
                                        <div className="space-y-3">
                                            {purchaseOrder.goods_receipts.map(
                                                (grn) => (
                                                    <div
                                                        key={grn.ulid}
                                                        className="space-y-2 rounded-md border border-border p-3"
                                                    >
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <div>
                                                                <p className="font-mono text-sm font-medium">
                                                                    {grn.grn_no}
                                                                </p>
                                                                <p className="text-xs text-muted-foreground tabular-nums">
                                                                    {grn.rcv_at}{' '}
                                                                    ·{' '}
                                                                    {
                                                                        grn.receiver
                                                                    }
                                                                    {grn.sj_no
                                                                        ? ` · SJ: ${grn.sj_no}`
                                                                        : ''}
                                                                </p>
                                                            </div>
                                                            {grn.file_url && (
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
                                                            )}
                                                        </div>
                                                        <ul className="space-y-1 text-xs text-muted-foreground">
                                                            {grn.items.map(
                                                                (item) => (
                                                                    <li
                                                                        key={
                                                                            item.id
                                                                        }
                                                                        className="tabular-nums"
                                                                    >
                                                                        {
                                                                            item.item_name
                                                                        }
                                                                        :{' '}
                                                                        <strong>
                                                                            {
                                                                                item.qty_rcv
                                                                            }{' '}
                                                                            {
                                                                                item.unit
                                                                            }
                                                                        </strong>
                                                                        {item.cond_note
                                                                            ? ` (${item.cond_note})`
                                                                            : ''}
                                                                    </li>
                                                                ),
                                                            )}
                                                        </ul>
                                                    </div>
                                                ),
                                            )}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        ) : (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">
                                        {t('grn.po_service_section')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-2 text-sm">
                                    {purchaseOrder.svc_ok_at ? (
                                        <>
                                            <div className="flex items-center gap-2 font-medium text-primary">
                                                <CheckCircle2
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                                {t(
                                                    'grn.service_confirmed_badge',
                                                )}
                                            </div>
                                            {purchaseOrder.svc_ok_by && (
                                                <p className="text-xs text-muted-foreground">
                                                    {t('grn.received_by')}:{' '}
                                                    {purchaseOrder.svc_ok_by}
                                                </p>
                                            )}
                                            {purchaseOrder.svc_note && (
                                                <p className="rounded-md border border-border bg-muted/30 p-2.5 text-xs text-muted-foreground">
                                                    {purchaseOrder.svc_note}
                                                </p>
                                            )}
                                        </>
                                    ) : (
                                        <p className="text-sm text-muted-foreground">
                                            {t('grn.po_service_pending')}
                                        </p>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">
                                    {t('po.uploaded_invoices')} (
                                    {purchaseOrder.invoices.length})
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {purchaseOrder.invoices.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">
                                        {t('po.no_invoices_yet')}
                                    </p>
                                ) : (
                                    <div className="space-y-3">
                                        {purchaseOrder.invoices.map((inv) => (
                                            <div
                                                key={inv.ulid}
                                                className="flex flex-col justify-between gap-3 rounded-md border border-border p-3 sm:flex-row sm:items-center"
                                            >
                                                <div>
                                                    <Link
                                                        href={`/invoices/${inv.ulid}`}
                                                        className="font-mono text-sm font-medium text-primary hover:underline"
                                                    >
                                                        {inv.inv_no}
                                                    </Link>
                                                    <p className="text-xs text-muted-foreground tabular-nums">
                                                        {inv.inv_dt}
                                                        {inv.due_dt
                                                            ? ` · Due ${inv.due_dt}`
                                                            : ''}
                                                    </p>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="font-semibold tabular-nums">
                                                        {formatCurrency(
                                                            inv.total_amt,
                                                            inv.currency,
                                                        )}
                                                    </span>
                                                    <StatusBadge
                                                        value={inv.match_stat}
                                                    />
                                                    <StatusBadge
                                                        value={inv.pay_stat}
                                                    />
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        asChild
                                                        className="min-h-10 cursor-pointer"
                                                    >
                                                        <Link
                                                            href={`/invoices/${inv.ulid}`}
                                                        >
                                                            {t(
                                                                'invoices.view_detail',
                                                            )}
                                                        </Link>
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    <div className="space-y-6 lg:col-span-4">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">
                                    {t('po.vendor_confirmation')}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2 text-sm">
                                {purchaseOrder.v_conf_at ? (
                                    <>
                                        <div className="flex items-center gap-2 font-medium text-primary">
                                            <CheckCircle2
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            {t('po.vendor_confirmed_at')}
                                        </div>
                                        <p className="tabular-nums">
                                            {t('po.eta')}:{' '}
                                            <strong>
                                                {purchaseOrder.v_eta_dt ?? '-'}
                                            </strong>
                                        </p>
                                        {purchaseOrder.v_note && (
                                            <p className="rounded-md border border-border bg-muted/30 p-2.5 text-xs text-muted-foreground">
                                                {purchaseOrder.v_note}
                                            </p>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-xs text-muted-foreground">
                                        {t('po.vendor_not_confirmed')}
                                    </p>
                                )}
                            </CardContent>
                        </Card>

                        {canShowDevVendorLink && devVendorUrl && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm">
                                        {t('po.dev_vendor_link_title')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <p className="text-xs text-muted-foreground">
                                        {t('po.dev_vendor_link_desc')}
                                    </p>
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
                                            {t('po.copy_vendor_link')}
                                        </Button>
                                        <Button
                                            variant="secondary"
                                            asChild
                                            className="min-h-11 cursor-pointer gap-1.5"
                                        >
                                            <a
                                                href={devVendorUrl}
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
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

PurchaseOrderShow.layout = {
    breadcrumbs: [
        { title: 'Purchase Orders', href: '/purchase-orders' },
        { title: 'Detail', href: '/purchase-orders' },
    ],
};
