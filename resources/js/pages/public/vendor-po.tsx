import { Head, router, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    Clock,
    Download,
    ShieldAlert,
    Upload,
} from 'lucide-react';
import type { ChangeEvent, FormEvent } from 'react';
import { useState } from 'react';
import { FormField } from '@/components/pengadaan/form-field';
import { LocaleToggle } from '@/components/pengadaan/locale-toggle';
import { StatusBadge } from '@/components/pengadaan/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/use-translation';
import {
    compressImageBeforeUpload,
    formatByteSize,
    validateUploadBatch,
} from '@/lib/image-compressor';

type VendorPortalProps = {
    state: 'valid' | 'expired' | 'closed' | 'invalid';
    token: string;
    po: {
        organization_name: string;
        tax_lbl: string;
        po_no: string;
        buy_type: 'goods' | 'service';
        currency: string;
        subtotal: number;
        tax_pct: number;
        tax_amt: number;
        total_amt: number;
        pay_days: number;
        ship_addr: string | null;
        notes: string | null;
        status: string;
        v_conf_at: string | null;
        v_eta_dt: string | null;
        v_note: string | null;
        vendor_name: string;
        department: string;
        pdf_url: string;
        items: Array<{
            id: number;
            item_name: string;
            unit: string;
            qty_ord: number;
            unit_price: number;
            line_total: number;
        }>;
        invoices: Array<{
            inv_no: string;
            inv_dt: string;
            currency: string;
            total_amt: number;
            match_stat: string;
        }>;
    } | null;
};

type InvoiceLineState = {
    po_item_id: number;
    item_name: string;
    unit: string;
    qty_bill: string;
    unit_price: string;
};

export default function VendorPortalPage({
    state,
    token,
    po,
}: VendorPortalProps) {
    const { t, formatCurrency } = useTranslation();
    const todayStr = new Date().toISOString().slice(0, 10);

    const confirmForm = useForm({
        eta_date: po?.v_eta_dt ?? todayStr,
        note: po?.v_note ?? '',
    });

    const [invNo, setInvNo] = useState('');
    const [invDt, setInvDt] = useState(todayStr);
    const [dueDt, setDueDt] = useState('');
    const [invoiceLines, setInvoiceLines] = useState<InvoiceLineState[]>(() =>
        po
            ? po.items.map((item) => ({
                  po_item_id: item.id,
                  item_name: item.item_name,
                  unit: item.unit,
                  qty_bill: String(item.qty_ord),
                  unit_price: String(item.unit_price),
              }))
            : [],
    );
    const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
    const [compressing, setCompressing] = useState(false);
    const [compressionInfo, setCompressionInfo] = useState<string | null>(null);
    const [invoiceError, setInvoiceError] = useState<string | null>(null);
    const [uploadingInvoice, setUploadingInvoice] = useState(false);

    const handleConfirmSubmit = (e: FormEvent): void => {
        e.preventDefault();
        confirmForm.post(`/v/po/${token}/confirm`, {
            preserveScroll: true,
        });
    };

    const handleAttachmentChange = async (
        e: ChangeEvent<HTMLInputElement>,
    ): Promise<void> => {
        const picked = e.target.files?.[0];
        if (!picked) {
            setAttachmentFile(null);
            return;
        }

        setInvoiceError(null);
        setCompressionInfo(null);

        const validation = validateUploadBatch([picked], { allowPdf: true });
        if (validation === 'unsupported_type') {
            setInvoiceError(t('vendor_portal.attachment_invalid'));
            setAttachmentFile(null);
            return;
        }

        if (picked.type === 'application/pdf') {
            setAttachmentFile(picked);
            setCompressionInfo(`PDF (${formatByteSize(picked.size)})`);
            return;
        }

        setCompressing(true);
        try {
            const compressed = await compressImageBeforeUpload(picked, 'doc');
            setAttachmentFile(compressed.file);
            setCompressionInfo(
                t('org_settings.logo_compressed_info')
                    .replace(
                        ':before',
                        formatByteSize(compressed.originalBytes),
                    )
                    .replace(
                        ':after',
                        formatByteSize(compressed.compressedBytes),
                    ),
            );
        } catch {
            setInvoiceError(t('vendor_portal.attachment_invalid'));
            setAttachmentFile(null);
        } finally {
            setCompressing(false);
        }
    };

    const handleInvoiceSubmit = (e: FormEvent): void => {
        e.preventDefault();
        if (!attachmentFile) {
            setInvoiceError(t('vendor_portal.attachment_invalid'));
            return;
        }

        setInvoiceError(null);
        setUploadingInvoice(true);

        router.post(
            `/v/po/${token}/invoices`,
            {
                inv_no: invNo,
                inv_dt: invDt,
                due_dt: dueDt || null,
                attachment: attachmentFile,
                items: invoiceLines.map((line) => ({
                    po_item_id: line.po_item_id,
                    qty_bill: Number.parseFloat(line.qty_bill) || 0,
                    unit_price: Number.parseFloat(line.unit_price) || 0,
                })),
            },
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    setInvNo('');
                    setDueDt('');
                    setAttachmentFile(null);
                    setCompressionInfo(null);
                },
                onError: (errors) => {
                    const first = Object.values(errors)[0];
                    setInvoiceError(
                        typeof first === 'string'
                            ? first
                            : t('vendor_portal.attachment_invalid'),
                    );
                },
                onFinish: () => setUploadingInvoice(false),
            },
        );
    };

    return (
        <>
            <Head
                title={
                    po
                        ? `${t('vendor_portal.title')} · ${po.po_no}`
                        : t('vendor_portal.title')
                }
            />

            <div className="min-h-screen bg-background px-4 py-6 text-foreground">
                <main className="mx-auto max-w-2xl space-y-5">
                    <header className="flex items-center justify-between gap-3">
                        <div>
                            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                                {po?.organization_name ?? 'Pengadaan'}
                            </p>
                            <h1 className="text-xl font-semibold">
                                {t('vendor_portal.title')}
                            </h1>
                        </div>
                        <LocaleToggle />
                    </header>

                    {state === 'invalid' && (
                        <Card>
                            <CardContent className="flex items-start gap-3 py-6">
                                <ShieldAlert
                                    className="mt-0.5 size-6 shrink-0 text-destructive"
                                    aria-hidden="true"
                                />
                                <div>
                                    <h2 className="font-semibold">
                                        {t('vendor_portal.invalid_title')}
                                    </h2>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {t('vendor_portal.invalid_desc')}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {state === 'expired' && (
                        <Card>
                            <CardContent className="flex items-start gap-3 py-6">
                                <Clock
                                    className="mt-0.5 size-6 shrink-0 text-amber-600"
                                    aria-hidden="true"
                                />
                                <div>
                                    <h2 className="font-semibold">
                                        {t('vendor_portal.expired_title')}
                                    </h2>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {t('vendor_portal.expired_desc')}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {state === 'closed' && (
                        <Card>
                            <CardContent className="flex items-start gap-3 py-6">
                                <CheckCircle2
                                    className="mt-0.5 size-6 shrink-0 text-muted-foreground"
                                    aria-hidden="true"
                                />
                                <div>
                                    <h2 className="font-semibold">
                                        {t('vendor_portal.closed_title')}
                                    </h2>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {t('vendor_portal.closed_desc')}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {state === 'valid' && po && (
                        <>
                            <Card>
                                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div>
                                        <p className="font-mono text-xs text-muted-foreground">
                                            {po.po_no} · {po.vendor_name}
                                        </p>
                                        <CardTitle className="mt-1 text-lg tabular-nums">
                                            {formatCurrency(
                                                po.total_amt,
                                                po.currency,
                                            )}
                                        </CardTitle>
                                        <p className="text-xs text-muted-foreground">
                                            NET {po.pay_days} · {po.department}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <StatusBadge value={po.status} />
                                        <Button
                                            asChild
                                            variant="outline"
                                            className="min-h-12 cursor-pointer gap-1.5"
                                        >
                                            <a
                                                href={po.pdf_url}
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
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    {po.ship_addr && (
                                        <p className="rounded-md border border-border bg-muted/30 p-3 text-xs">
                                            <span className="font-medium text-muted-foreground">
                                                {t('po.ship_addr')}:{' '}
                                            </span>
                                            {po.ship_addr}
                                        </p>
                                    )}
                                    <ul className="divide-y divide-border rounded-md border border-border text-sm">
                                        {po.items.map((item) => (
                                            <li
                                                key={item.id}
                                                className="flex justify-between gap-3 px-3 py-2.5"
                                            >
                                                <div>
                                                    <p className="font-medium">
                                                        {item.item_name}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground tabular-nums">
                                                        {item.qty_ord}{' '}
                                                        {item.unit} ×{' '}
                                                        {formatCurrency(
                                                            item.unit_price,
                                                            po.currency,
                                                        )}
                                                    </p>
                                                </div>
                                                <span className="shrink-0 font-medium tabular-nums">
                                                    {formatCurrency(
                                                        item.line_total,
                                                        po.currency,
                                                    )}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">
                                        {t('vendor_portal.confirm_heading')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {po.v_conf_at && (
                                        <div
                                            role="status"
                                            className="mb-4 flex items-center gap-2 rounded-md border border-primary/40 bg-primary/10 p-3 text-xs font-medium text-foreground"
                                        >
                                            <CheckCircle2
                                                className="size-4 shrink-0 text-primary"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                {t(
                                                    'vendor_portal.confirmed_badge',
                                                )}{' '}
                                                (ETA: {po.v_eta_dt})
                                            </span>
                                        </div>
                                    )}
                                    <form
                                        action={`/v/po/${token}/confirm`}
                                        method="POST"
                                        onSubmit={handleConfirmSubmit}
                                        className="space-y-4"
                                    >
                                        <FormField
                                            id="vendor-eta"
                                            name="eta_date"
                                            type="date"
                                            required
                                            label={t('vendor_portal.eta_label')}
                                            value={confirmForm.data.eta_date}
                                            onChange={(e) =>
                                                confirmForm.setData(
                                                    'eta_date',
                                                    e.target.value,
                                                )
                                            }
                                            error={confirmForm.errors.eta_date}
                                        />
                                        <FormField
                                            id="vendor-note"
                                            label={t(
                                                'vendor_portal.note_label',
                                            )}
                                            error={confirmForm.errors.note}
                                        >
                                            <textarea
                                                id="vendor-note"
                                                name="note"
                                                rows={2}
                                                aria-invalid={
                                                    confirmForm.errors.note
                                                        ? 'true'
                                                        : 'false'
                                                }
                                                value={confirmForm.data.note}
                                                onChange={(e) =>
                                                    confirmForm.setData(
                                                        'note',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder={t(
                                                    'vendor_portal.note_placeholder',
                                                )}
                                                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base"
                                            />
                                        </FormField>
                                        <Button
                                            type="submit"
                                            disabled={confirmForm.processing}
                                            className="min-h-12 w-full cursor-pointer text-base"
                                        >
                                            {po.v_conf_at
                                                ? t(
                                                      'vendor_portal.update_eta_button',
                                                  )
                                                : t(
                                                      'vendor_portal.confirm_button',
                                                  )}
                                        </Button>
                                    </form>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">
                                        {t('vendor_portal.invoice_heading')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <form
                                        action={`/v/po/${token}/invoices`}
                                        method="POST"
                                        onSubmit={handleInvoiceSubmit}
                                        className="space-y-4"
                                    >
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                            <FormField
                                                id="inv-no"
                                                name="inv_no"
                                                required
                                                label={t(
                                                    'vendor_portal.inv_no',
                                                )}
                                                value={invNo}
                                                onChange={(e) =>
                                                    setInvNo(e.target.value)
                                                }
                                            />
                                            <FormField
                                                id="inv-dt"
                                                name="inv_dt"
                                                type="date"
                                                required
                                                label={t(
                                                    'vendor_portal.inv_dt',
                                                )}
                                                value={invDt}
                                                onChange={(e) =>
                                                    setInvDt(e.target.value)
                                                }
                                            />
                                            <FormField
                                                id="due-dt"
                                                name="due_dt"
                                                type="date"
                                                label={t(
                                                    'vendor_portal.due_dt',
                                                )}
                                                value={dueDt}
                                                onChange={(e) =>
                                                    setDueDt(e.target.value)
                                                }
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <p className="text-xs font-medium text-muted-foreground">
                                                {t(
                                                    'vendor_portal.items_heading',
                                                )}
                                            </p>
                                            {invoiceLines.map((line, idx) => (
                                                <div
                                                    key={line.po_item_id}
                                                    className="grid grid-cols-1 gap-2 rounded-md border border-border p-3 sm:grid-cols-12"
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
                                                        <label
                                                            htmlFor={`inv-qty-${idx}`}
                                                            className="mb-1 block text-xs text-muted-foreground"
                                                        >
                                                            {t(
                                                                'vendor_portal.qty_billed',
                                                            )}
                                                        </label>
                                                        <Input
                                                            id={`inv-qty-${idx}`}
                                                            name={`items[${idx}][qty_bill]`}
                                                            type="text"
                                                            inputMode="decimal"
                                                            required
                                                            value={
                                                                line.qty_bill
                                                            }
                                                            onChange={(e) =>
                                                                setInvoiceLines(
                                                                    (prev) =>
                                                                        prev.map(
                                                                            (
                                                                                row,
                                                                                i,
                                                                            ) =>
                                                                                i ===
                                                                                idx
                                                                                    ? {
                                                                                          ...row,
                                                                                          qty_bill:
                                                                                              e
                                                                                                  .target
                                                                                                  .value,
                                                                                      }
                                                                                    : row,
                                                                        ),
                                                                )
                                                            }
                                                            className="min-h-11 text-right text-base tabular-nums"
                                                        />
                                                    </div>
                                                    <div className="sm:col-span-3">
                                                        <label
                                                            htmlFor={`inv-price-${idx}`}
                                                            className="mb-1 block text-xs text-muted-foreground"
                                                        >
                                                            {t('pr.unit_price')}
                                                        </label>
                                                        <Input
                                                            id={`inv-price-${idx}`}
                                                            name={`items[${idx}][unit_price]`}
                                                            type="text"
                                                            inputMode="decimal"
                                                            required
                                                            value={
                                                                line.unit_price
                                                            }
                                                            onChange={(e) =>
                                                                setInvoiceLines(
                                                                    (prev) =>
                                                                        prev.map(
                                                                            (
                                                                                row,
                                                                                i,
                                                                            ) =>
                                                                                i ===
                                                                                idx
                                                                                    ? {
                                                                                          ...row,
                                                                                          unit_price:
                                                                                              e
                                                                                                  .target
                                                                                                  .value,
                                                                                      }
                                                                                    : row,
                                                                        ),
                                                                )
                                                            }
                                                            className="min-h-11 text-right text-base tabular-nums"
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="space-y-1.5">
                                            <label
                                                htmlFor="inv-attachment"
                                                className="block text-sm font-medium"
                                            >
                                                {t(
                                                    'vendor_portal.attachment_label',
                                                )}{' '}
                                                *
                                            </label>
                                            <input
                                                id="inv-attachment"
                                                name="attachment"
                                                type="file"
                                                accept="application/pdf,image/jpeg,image/png,image/webp"
                                                required
                                                disabled={
                                                    compressing ||
                                                    uploadingInvoice
                                                }
                                                onChange={
                                                    handleAttachmentChange
                                                }
                                                className="block min-h-11 w-full cursor-pointer rounded-md border border-input bg-background px-3 py-2 text-sm file:mr-3 file:rounded file:border-0 file:bg-muted file:px-3 file:py-1 file:text-xs file:font-medium"
                                            />
                                            {compressing && (
                                                <p className="text-xs text-muted-foreground">
                                                    {t(
                                                        'vendor_portal.attachment_compressing',
                                                    )}
                                                </p>
                                            )}
                                            {compressionInfo && (
                                                <p className="text-xs text-muted-foreground tabular-nums">
                                                    {compressionInfo}
                                                </p>
                                            )}
                                        </div>

                                        {invoiceError && (
                                            <p
                                                role="alert"
                                                className="text-sm font-medium text-destructive"
                                            >
                                                {invoiceError}
                                            </p>
                                        )}

                                        <Button
                                            type="submit"
                                            disabled={
                                                compressing || uploadingInvoice
                                            }
                                            className="min-h-12 w-full cursor-pointer gap-2 text-base"
                                        >
                                            <Upload
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            {t(
                                                'vendor_portal.upload_invoice_button',
                                            )}
                                        </Button>
                                    </form>
                                </CardContent>
                            </Card>

                            {po.invoices.length > 0 && (
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-base">
                                            {t(
                                                'vendor_portal.submitted_invoices',
                                            )}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-2">
                                        {po.invoices.map((inv) => (
                                            <div
                                                key={inv.inv_no}
                                                className="flex items-center justify-between gap-2 rounded-md border border-border p-3 text-sm"
                                            >
                                                <div>
                                                    <p className="font-mono font-medium">
                                                        {inv.inv_no}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground tabular-nums">
                                                        {inv.inv_dt}
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-semibold tabular-nums">
                                                        {formatCurrency(
                                                            inv.total_amt,
                                                            inv.currency,
                                                        )}
                                                    </span>
                                                    <StatusBadge
                                                        value={inv.match_stat}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </CardContent>
                                </Card>
                            )}
                        </>
                    )}
                </main>
            </div>
        </>
    );
}
