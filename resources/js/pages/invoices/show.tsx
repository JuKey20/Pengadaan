import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    CheckCircle2,
    FileText,
    Lock,
    RefreshCw,
    ShieldAlert,
} from 'lucide-react';
import type { ChangeEvent, FormEvent } from 'react';
import { useState } from 'react';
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

type MatchLineReport = {
    po_item_id?: number;
    item_name: string;
    ordered_qty: number;
    received_qty: number;
    billed_qty: number;
    po_price: number;
    inv_price: number;
    price_variance_pct: number;
    line_issues: string[];
};

type MatchReportJson = {
    mode?: '3_way' | '2_way';
    tolerance_pct?: number;
    service_confirmed?: boolean;
    issues?: string[];
    lines?: MatchLineReport[];
    evaluated_at?: string;
} | null;

type InvoiceShowProps = {
    invoice: {
        ulid: string;
        inv_no: string;
        inv_dt: string;
        due_dt: string | null;
        currency: string;
        subtotal: number;
        tax_amt: number;
        total_amt: number;
        src_type: string;
        match_stat: string;
        match_json: MatchReportJson;
        ovr_note: string | null;
        ovr_by: string | null;
        pay_stat: string;
        paid_at: string | null;
        file_url: string | null;
        pay_file_url: string | null;
        vendor: {
            name: string;
            email: string | null;
            bank_name: string | null;
            bank_acct: string | null;
            bank_hold: string | null;
        } | null;
        po: {
            ulid: string;
            po_no: string;
            buy_type: 'goods' | 'service';
            status: string;
            svc_ok_at: string | null;
            department: string;
        } | null;
        items: Array<{
            id: number;
            po_item_id: number | null;
            item_name: string;
            qty_bill: number;
            unit_price: number;
            line_total: number;
        }>;
    };
    abilities: {
        can_rematch: boolean;
        can_override: boolean;
        can_pay: boolean;
    };
};

export default function InvoiceShow({ invoice, abilities }: InvoiceShowProps) {
    const { t, formatCurrency } = useTranslation();
    const [rematching, setRematching] = useState(false);
    const [overrideOpen, setOverrideOpen] = useState(false);
    const [compressingProof, setCompressingProof] = useState(false);
    const [proofInfo, setProofInfo] = useState<string | null>(null);
    const [proofError, setProofError] = useState<string | null>(null);

    const overrideForm = useForm({
        note: '',
    });

    const paymentForm = useForm<{
        pay_stat: 'scheduled' | 'paid';
        proof_file: File | null;
    }>({
        pay_stat: invoice.pay_stat === 'scheduled' ? 'paid' : 'scheduled',
        proof_file: null,
    });

    const isGoods = (invoice.po?.buy_type ?? 'goods') === 'goods';
    const issues = invoice.match_json?.issues ?? [];
    const lines = invoice.match_json?.lines ?? [];

    const issueLabel = (code: string): string => {
        const key = `invoices.issue_${code}`;
        return t(key, code);
    };

    const handleRematch = (): void => {
        setRematching(true);
        router.post(
            `/invoices/${invoice.ulid}/rematch`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setRematching(false),
            },
        );
    };

    const handleOverrideSubmit = (e: FormEvent): void => {
        e.preventDefault();
        overrideForm.post(`/invoices/${invoice.ulid}/override`, {
            preserveScroll: true,
            onSuccess: () => {
                setOverrideOpen(false);
                overrideForm.reset();
            },
        });
    };

    const handleProofFileChange = async (
        e: ChangeEvent<HTMLInputElement>,
    ): Promise<void> => {
        const file = e.target.files?.[0];
        setProofInfo(null);
        setProofError(null);

        if (!file) {
            paymentForm.setData('proof_file', null);
            return;
        }

        const validationError = validateUploadBatch([file], { allowPdf: true });
        if (validationError !== null) {
            setProofError(t('vendor_portal.attachment_invalid'));
            paymentForm.setData('proof_file', null);
            e.target.value = '';
            return;
        }

        if (file.type === 'application/pdf') {
            paymentForm.setData('proof_file', file);
            setProofInfo(`${file.name} (${formatByteSize(file.size)})`);
            return;
        }

        setCompressingProof(true);
        try {
            const compressed = await compressImageBeforeUpload(file, 'doc');
            paymentForm.setData('proof_file', compressed.file);
            setProofInfo(
                `${compressed.file.name} (${formatByteSize(compressed.originalBytes)} -> ${formatByteSize(compressed.compressedBytes)})`,
            );
        } catch {
            setProofError(t('vendor_portal.attachment_invalid'));
            paymentForm.setData('proof_file', null);
        } finally {
            setCompressingProof(false);
        }
    };

    const submitPaymentStatus = (nextStatus: 'scheduled' | 'paid'): void => {
        paymentForm.transform((data) => ({
            ...data,
            pay_stat: nextStatus,
        }));
        paymentForm.post(`/invoices/${invoice.ulid}/payment`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                paymentForm.setData('proof_file', null);
                setProofInfo(null);
                setProofError(null);
            },
        });
    };

    return (
        <>
            <Head
                title={`${invoice.inv_no} · ${invoice.vendor?.name ?? 'Invoice'}`}
            />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={invoice.inv_no}
                    subtitle={
                        invoice.vendor
                            ? `${invoice.vendor.name} · ${invoice.inv_dt}`
                            : invoice.inv_dt
                    }
                    actions={
                        <div
                            data-tour="invoice-override-actions"
                            className="flex flex-wrap items-center gap-2"
                        >
                            <Button
                                variant="outline"
                                asChild
                                className="min-h-11 cursor-pointer"
                            >
                                <Link href="/invoices">
                                    <ArrowLeft
                                        className="mr-1.5 size-4"
                                        aria-hidden="true"
                                    />
                                    {t('invoices.back_to_list')}
                                </Link>
                            </Button>

                            {invoice.file_url && (
                                <Button
                                    variant="outline"
                                    asChild
                                    className="min-h-11 cursor-pointer gap-1.5"
                                >
                                    <a
                                        href={invoice.file_url}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <FileText
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        {t('invoices.view_invoice_file')}
                                    </a>
                                </Button>
                            )}

                            {abilities.can_rematch && (
                                <Button
                                    type="button"
                                    variant="secondary"
                                    disabled={rematching}
                                    onClick={handleRematch}
                                    className="min-h-11 cursor-pointer gap-1.5"
                                >
                                    <RefreshCw
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    {t('invoices.rematch_action')}
                                </Button>
                            )}

                            {abilities.can_override && (
                                <FormDialog
                                    open={overrideOpen}
                                    onOpenChange={setOverrideOpen}
                                    title={t('invoices.override_title')}
                                    description={t('invoices.override_desc')}
                                    action={`/invoices/${invoice.ulid}/override`}
                                    onSubmit={handleOverrideSubmit}
                                    processing={overrideForm.processing}
                                    submitLabel={t('invoices.override_action')}
                                    trigger={
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            className="min-h-11 cursor-pointer gap-1.5"
                                        >
                                            <ShieldAlert
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            {t('invoices.override_action')}
                                        </Button>
                                    }
                                >
                                    <FormField
                                        id="override-note"
                                        label={t(
                                            'invoices.override_reason_label',
                                        )}
                                        error={overrideForm.errors.note}
                                    >
                                        <textarea
                                            id="override-note"
                                            name="note"
                                            rows={3}
                                            required
                                            aria-invalid={
                                                overrideForm.errors.note
                                                    ? 'true'
                                                    : 'false'
                                            }
                                            value={overrideForm.data.note}
                                            onChange={(e) =>
                                                overrideForm.setData(
                                                    'note',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={t(
                                                'invoices.override_reason_placeholder',
                                            )}
                                            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm"
                                        />
                                    </FormField>
                                </FormDialog>
                            )}
                        </div>
                    }
                />

                {invoice.match_stat === 'variance_detected' &&
                    issues.length > 0 && (
                        <div
                            role="alert"
                            className="rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm"
                        >
                            <div className="flex items-center gap-2 font-semibold text-destructive">
                                <AlertTriangle
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                {t('invoices.issues_heading')}
                            </div>
                            <ul className="mt-2 list-disc space-y-1 pl-5 text-destructive">
                                {issues.map((code) => (
                                    <li key={code}>{issueLabel(code)}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                {invoice.match_stat === 'override_approved' &&
                    invoice.ovr_note && (
                        <div className="rounded-md border border-border bg-muted/40 p-4 text-sm">
                            <p className="font-semibold">
                                {t('invoices.override_banner_title')}
                                {invoice.ovr_by ? ` (${invoice.ovr_by})` : ''}
                            </p>
                            <p className="mt-1 text-muted-foreground">
                                {invoice.ovr_note}
                            </p>
                        </div>
                    )}

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="space-y-6 lg:col-span-8">
                        <Card data-tour="invoice-match-table">
                            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                                <CardTitle className="text-base">
                                    {isGoods
                                        ? t('invoices.comparison_heading')
                                        : t(
                                              'invoices.comparison_service_heading',
                                          )}
                                </CardTitle>
                                <div
                                    data-tour="invoice-match-status"
                                    className="flex flex-wrap items-center gap-2"
                                >
                                    <StatusBadge value={invoice.match_stat} />
                                    <StatusBadge value={invoice.pay_stat} />
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                                    <div>
                                        <dt className="text-xs text-muted-foreground">
                                            {t('po.number')}
                                        </dt>
                                        <dd className="font-mono text-xs font-semibold">
                                            {invoice.po ? (
                                                <Link
                                                    href={`/purchase-orders/${invoice.po.ulid}`}
                                                    className="text-primary hover:underline"
                                                >
                                                    {invoice.po.po_no}
                                                </Link>
                                            ) : (
                                                '-'
                                            )}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs text-muted-foreground">
                                            {t('po.department')}
                                        </dt>
                                        <dd className="font-medium">
                                            {invoice.po?.department ?? '-'}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-xs text-muted-foreground">
                                            {t('invoices.tolerance_label')}
                                        </dt>
                                        <dd className="font-medium tabular-nums">
                                            {invoice.match_json
                                                ?.tolerance_pct ?? 1}
                                            %
                                        </dd>
                                    </div>
                                </dl>

                                <div className="overflow-x-auto rounded-md border border-border">
                                    <table className="w-full text-left text-sm">
                                        <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground uppercase">
                                            <tr>
                                                <th className="px-3 py-2.5 font-medium">
                                                    {t('invoices.col_item')}
                                                </th>
                                                <th className="px-3 py-2.5 text-right font-medium">
                                                    {t('invoices.col_po_qty')}
                                                </th>
                                                {isGoods && (
                                                    <th className="px-3 py-2.5 text-right font-medium">
                                                        {t(
                                                            'invoices.col_grn_qty',
                                                        )}
                                                    </th>
                                                )}
                                                <th className="px-3 py-2.5 text-right font-medium">
                                                    {t('invoices.col_inv_qty')}
                                                </th>
                                                <th className="px-3 py-2.5 text-right font-medium">
                                                    {t('invoices.col_po_price')}
                                                </th>
                                                <th className="px-3 py-2.5 text-right font-medium">
                                                    {t(
                                                        'invoices.col_inv_price',
                                                    )}
                                                </th>
                                                <th className="px-3 py-2.5 text-right font-medium">
                                                    {t('invoices.col_variance')}
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {lines.length > 0
                                                ? lines.map((line, index) => {
                                                      const hasIssue =
                                                          line.line_issues
                                                              .length > 0;

                                                      return (
                                                          <tr
                                                              key={`${line.item_name}-${index}`}
                                                              className={
                                                                  hasIssue
                                                                      ? 'bg-destructive/5'
                                                                      : undefined
                                                              }
                                                          >
                                                              <td className="px-3 py-2.5">
                                                                  <p className="font-medium">
                                                                      {
                                                                          line.item_name
                                                                      }
                                                                  </p>
                                                                  {hasIssue && (
                                                                      <p className="text-xs text-destructive">
                                                                          {line.line_issues
                                                                              .map(
                                                                                  issueLabel,
                                                                              )
                                                                              .join(
                                                                                  ' · ',
                                                                              )}
                                                                      </p>
                                                                  )}
                                                              </td>
                                                              <td className="px-3 py-2.5 text-right tabular-nums">
                                                                  {
                                                                      line.ordered_qty
                                                                  }
                                                              </td>
                                                              {isGoods && (
                                                                  <td className="px-3 py-2.5 text-right tabular-nums">
                                                                      {
                                                                          line.received_qty
                                                                      }
                                                                  </td>
                                                              )}
                                                              <td className="px-3 py-2.5 text-right font-medium tabular-nums">
                                                                  {
                                                                      line.billed_qty
                                                                  }
                                                              </td>
                                                              <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                                                                  {formatCurrency(
                                                                      line.po_price,
                                                                      invoice.currency,
                                                                  )}
                                                              </td>
                                                              <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                                                                  {formatCurrency(
                                                                      line.inv_price,
                                                                      invoice.currency,
                                                                  )}
                                                              </td>
                                                              <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                                                                  {line.price_variance_pct >
                                                                  0
                                                                      ? `+${line.price_variance_pct}%`
                                                                      : '0%'}
                                                              </td>
                                                          </tr>
                                                      );
                                                  })
                                                : invoice.items.map((item) => (
                                                      <tr key={item.id}>
                                                          <td className="px-3 py-2.5 font-medium">
                                                              {item.item_name}
                                                          </td>
                                                          <td className="px-3 py-2.5 text-right">
                                                              -
                                                          </td>
                                                          {isGoods && (
                                                              <td className="px-3 py-2.5 text-right">
                                                                  -
                                                              </td>
                                                          )}
                                                          <td className="px-3 py-2.5 text-right tabular-nums">
                                                              {item.qty_bill}
                                                          </td>
                                                          <td className="px-3 py-2.5 text-right">
                                                              -
                                                          </td>
                                                          <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                                                              {formatCurrency(
                                                                  item.unit_price,
                                                                  invoice.currency,
                                                              )}
                                                          </td>
                                                          <td className="px-3 py-2.5 text-right">
                                                              -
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
                                                invoice.subtotal,
                                                invoice.currency,
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">
                                            {t('pr.tax')}
                                        </span>
                                        <span>
                                            {formatCurrency(
                                                invoice.tax_amt,
                                                invoice.currency,
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
                                        <span>{t('po.total')}</span>
                                        <span>
                                            {formatCurrency(
                                                invoice.total_amt,
                                                invoice.currency,
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="space-y-6 lg:col-span-4">
                        <Card data-tour="invoice-payment-panel">
                            <CardHeader>
                                <CardTitle className="text-base">
                                    {t('invoices.payment_heading')}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4 text-sm">
                                {invoice.vendor &&
                                    (invoice.vendor.bank_name ||
                                        invoice.vendor.bank_acct) && (
                                        <div className="rounded-md border border-border bg-muted/30 p-3 text-xs">
                                            <p className="font-medium text-muted-foreground">
                                                {t(
                                                    'invoices.payment_bank_info',
                                                )}
                                            </p>
                                            <p className="mt-1 font-semibold">
                                                {invoice.vendor.bank_name ??
                                                    '-'}{' '}
                                                ·{' '}
                                                <span className="font-mono">
                                                    {invoice.vendor.bank_acct ??
                                                        '-'}
                                                </span>
                                            </p>
                                            {invoice.vendor.bank_hold && (
                                                <p className="text-muted-foreground">
                                                    a.n.{' '}
                                                    {invoice.vendor.bank_hold}
                                                </p>
                                            )}
                                        </div>
                                    )}

                                {invoice.pay_stat === 'paid' ? (
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-2 font-semibold text-primary">
                                            <CheckCircle2
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            {t('status.paid')}
                                        </div>
                                        {invoice.paid_at && (
                                            <p className="text-xs text-muted-foreground tabular-nums">
                                                {t('invoices.paid_at')}:{' '}
                                                {invoice.paid_at.slice(0, 10)}
                                            </p>
                                        )}
                                        {invoice.pay_file_url && (
                                            <Button
                                                variant="outline"
                                                asChild
                                                className="min-h-11 w-full cursor-pointer gap-1.5"
                                            >
                                                <a
                                                    href={invoice.pay_file_url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                >
                                                    <FileText
                                                        className="size-4"
                                                        aria-hidden="true"
                                                    />
                                                    {t(
                                                        'invoices.view_payment_proof',
                                                    )}
                                                </a>
                                            </Button>
                                        )}
                                    </div>
                                ) : abilities.can_pay ? (
                                    <div className="space-y-3">
                                        <FormField
                                            id="payment-proof"
                                            label={t(
                                                'invoices.proof_file_label',
                                            )}
                                            error={
                                                proofError ??
                                                paymentForm.errors.proof_file
                                            }
                                        >
                                            <input
                                                id="payment-proof"
                                                type="file"
                                                accept=".pdf,image/jpeg,image/png,image/webp"
                                                onChange={handleProofFileChange}
                                                className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-input file:bg-background file:px-3 file:py-2 file:text-xs file:font-medium"
                                            />
                                            {compressingProof && (
                                                <p className="text-xs text-muted-foreground">
                                                    {t(
                                                        'invoices.proof_compressing',
                                                    )}
                                                </p>
                                            )}
                                            {proofInfo && (
                                                <p className="text-xs text-muted-foreground tabular-nums">
                                                    {proofInfo}
                                                </p>
                                            )}
                                        </FormField>

                                        <div className="flex flex-col gap-2">
                                            {invoice.pay_stat !==
                                                'scheduled' && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    disabled={
                                                        paymentForm.processing ||
                                                        compressingProof
                                                    }
                                                    onClick={() =>
                                                        submitPaymentStatus(
                                                            'scheduled',
                                                        )
                                                    }
                                                    className="min-h-11 w-full cursor-pointer"
                                                >
                                                    {t(
                                                        'invoices.mark_scheduled',
                                                    )}
                                                </Button>
                                            )}
                                            <Button
                                                type="button"
                                                disabled={
                                                    paymentForm.processing ||
                                                    compressingProof
                                                }
                                                onClick={() =>
                                                    submitPaymentStatus('paid')
                                                }
                                                className="min-h-11 w-full cursor-pointer"
                                            >
                                                {t('invoices.mark_paid')}
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                                        <div className="flex items-center gap-1.5 font-medium text-foreground">
                                            <Lock
                                                className="size-3.5"
                                                aria-hidden="true"
                                            />
                                            {t('status.unpaid')}
                                        </div>
                                        <p className="mt-1">
                                            {t('invoices.payment_locked_desc')}
                                        </p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </>
    );
}

InvoiceShow.layout = {
    breadcrumbs: [
        { title: 'Invoices & 3-Way Match', href: '/invoices' },
        { title: 'Detail', href: '/invoices' },
    ],
};
