import { Head, router } from '@inertiajs/react';
import { Download, FileSpreadsheet, RefreshCw } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { EmptyState } from '@/components/pengadaan/empty-state';
import { FormField } from '@/components/pengadaan/form-field';
import { PageHeader } from '@/components/pengadaan/page-header';
import { RadioCardGroup } from '@/components/pengadaan/radio-card-group';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';

type ExportPresetOption = {
    value: 'accurate' | 'jurnal' | 'xero' | 'quickbooks';
    label: string;
    columns_count: number;
};

type AccountingExportProps = {
    presets: ExportPresetOption[];
    preview: {
        invoice_count: number;
        line_count: number;
        total_amount: number;
        headers: string[];
        sample_rows: string[][];
    };
    currency: string;
    filters: {
        preset: 'accurate' | 'jurnal' | 'xero' | 'quickbooks';
        file_format: 'csv' | 'xls';
        date_from: string;
        date_to: string;
        match_scope: 'matched_only' | 'all';
        pay_stat: 'all' | 'unpaid' | 'scheduled' | 'paid';
    };
};

export default function AccountingExportPage({
    presets,
    preview,
    currency,
    filters,
}: AccountingExportProps) {
    const { t, formatCurrency } = useTranslation();

    const [preset, setPreset] = useState(filters.preset);
    const [fileFormat, setFileFormat] = useState<'csv' | 'xls'>(
        filters.file_format,
    );
    const [dateFrom, setDateFrom] = useState(filters.date_from);
    const [dateTo, setDateTo] = useState(filters.date_to);
    const [matchScope, setMatchScope] = useState<'matched_only' | 'all'>(
        filters.match_scope,
    );
    const [payStat, setPayStat] = useState<
        'all' | 'unpaid' | 'scheduled' | 'paid'
    >(filters.pay_stat);

    const buildQueryParams = (): URLSearchParams => {
        const params = new URLSearchParams();
        params.set('preset', preset);
        params.set('file_format', fileFormat);
        params.set('match_scope', matchScope);
        params.set('pay_stat', payStat);
        if (dateFrom) {
            params.set('date_from', dateFrom);
        }
        if (dateTo) {
            params.set('date_to', dateTo);
        }
        return params;
    };

    const handleRefreshPreview = (e: FormEvent): void => {
        e.preventDefault();
        router.get(
            '/reports/export',
            {
                preset,
                file_format: fileFormat,
                date_from: dateFrom,
                date_to: dateTo,
                match_scope: matchScope,
                pay_stat: payStat,
            },
            { preserveState: true, replace: true },
        );
    };

    const downloadUrl = `/reports/export/download?${buildQueryParams().toString()}`;

    return (
        <>
            <Head title={t('exports.title')} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title={t('exports.title')}
                    subtitle={t('exports.subtitle')}
                />

                <form onSubmit={handleRefreshPreview} className="space-y-6">
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                        <Card className="lg:col-span-7">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <FileSpreadsheet
                                        className="size-4 text-primary"
                                        aria-hidden="true"
                                    />
                                    {t('exports.preset_heading')}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div data-tour="export-presets">
                                    <RadioCardGroup
                                        legend={t('exports.preset_heading')}
                                        name="preset"
                                        value={preset}
                                        onChange={(next) => {
                                            setPreset(next);
                                            router.get(
                                                '/reports/export',
                                                {
                                                    preset: next,
                                                    file_format: fileFormat,
                                                    date_from: dateFrom,
                                                    date_to: dateTo,
                                                    match_scope: matchScope,
                                                    pay_stat: payStat,
                                                },
                                                {
                                                    preserveState: true,
                                                    replace: true,
                                                },
                                            );
                                        }}
                                        options={presets.map((p) => ({
                                            value: p.value,
                                            label: `${p.label} (${p.columns_count} ${t('exports.columns_label')})`,
                                        }))}
                                    />
                                </div>

                                <div data-tour="export-format">
                                    <RadioCardGroup
                                        legend={t('exports.format_heading')}
                                        name="file_format"
                                        value={fileFormat}
                                        onChange={setFileFormat}
                                        options={[
                                            {
                                                value: 'csv',
                                                label: t(
                                                    'exports.format_csv_label',
                                                ),
                                            },
                                            {
                                                value: 'xls',
                                                label: t(
                                                    'exports.format_xls_label',
                                                ),
                                            },
                                        ]}
                                    />
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    {fileFormat === 'csv'
                                        ? t('exports.format_csv_desc')
                                        : t('exports.format_xls_desc')}
                                </p>
                            </CardContent>
                        </Card>

                        <Card className="lg:col-span-5">
                            <CardHeader>
                                <CardTitle className="text-base">
                                    {t('exports.filter_heading')}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <FormField
                                        id="export-date-from"
                                        name="date_from"
                                        type="date"
                                        label={t('exports.date_from')}
                                        value={dateFrom}
                                        onChange={(e) =>
                                            setDateFrom(e.target.value)
                                        }
                                    />
                                    <FormField
                                        id="export-date-to"
                                        name="date_to"
                                        type="date"
                                        label={t('exports.date_to')}
                                        value={dateTo}
                                        onChange={(e) =>
                                            setDateTo(e.target.value)
                                        }
                                    />
                                </div>

                                <FormField
                                    id="export-match-scope"
                                    label={t('exports.match_scope')}
                                >
                                    <select
                                        id="export-match-scope"
                                        value={matchScope}
                                        onChange={(e) =>
                                            setMatchScope(
                                                e.target.value as
                                                    | 'matched_only'
                                                    | 'all',
                                            )
                                        }
                                        className="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
                                    >
                                        <option value="matched_only">
                                            {t('exports.scope_matched_only')}
                                        </option>
                                        <option value="all">
                                            {t('exports.scope_all')}
                                        </option>
                                    </select>
                                </FormField>

                                <FormField
                                    id="export-pay-stat"
                                    label={t('exports.pay_status')}
                                >
                                    <select
                                        id="export-pay-stat"
                                        value={payStat}
                                        onChange={(e) =>
                                            setPayStat(
                                                e.target.value as
                                                    | 'all'
                                                    | 'unpaid'
                                                    | 'scheduled'
                                                    | 'paid',
                                            )
                                        }
                                        className="flex h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
                                    >
                                        <option value="all">
                                            {t('invoices.filter_all_pay')}
                                        </option>
                                        <option value="paid">
                                            {t('status.paid')}
                                        </option>
                                        <option value="scheduled">
                                            {t('status.scheduled')}
                                        </option>
                                        <option value="unpaid">
                                            {t('status.unpaid')}
                                        </option>
                                    </select>
                                </FormField>

                                <div
                                    data-tour="export-download-btn"
                                    className="flex flex-wrap gap-2 pt-2"
                                >
                                    <Button
                                        type="submit"
                                        variant="outline"
                                        className="min-h-11 flex-1 cursor-pointer gap-1.5"
                                    >
                                        <RefreshCw
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        {t('exports.apply_preview')}
                                    </Button>

                                    <Button
                                        asChild
                                        className="min-h-11 flex-1 cursor-pointer gap-1.5"
                                    >
                                        <a href={downloadUrl}>
                                            <Download
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                            {t('exports.download_button')}
                                        </a>
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </form>

                <Card data-tour="export-preview">
                    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
                        <CardTitle className="text-base">
                            {t('exports.preview_heading')}
                        </CardTitle>
                        <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
                            <span>
                                {t('exports.preview_invoices')}:{' '}
                                <strong>{preview.invoice_count}</strong>
                            </span>
                            <span>
                                {t('exports.preview_lines')}:{' '}
                                <strong>{preview.line_count}</strong>
                            </span>
                            <span>
                                {t('exports.preview_total')}:{' '}
                                <strong>
                                    {formatCurrency(
                                        preview.total_amount,
                                        currency,
                                    )}
                                </strong>
                            </span>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {preview.sample_rows.length === 0 ? (
                            <EmptyState message={t('exports.preview_empty')} />
                        ) : (
                            <div className="overflow-x-auto rounded-md border border-border">
                                <table className="w-full text-left text-xs">
                                    <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                                        <tr>
                                            {preview.headers.map((header) => (
                                                <th
                                                    key={header}
                                                    className="px-3 py-2 font-medium whitespace-nowrap"
                                                >
                                                    {header}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {preview.sample_rows.map(
                                            (row, rowIdx) => (
                                                <tr key={rowIdx}>
                                                    {row.map(
                                                        (cell, cellIdx) => (
                                                            <td
                                                                key={cellIdx}
                                                                className="px-3 py-2 whitespace-nowrap tabular-nums"
                                                            >
                                                                {cell}
                                                            </td>
                                                        ),
                                                    )}
                                                </tr>
                                            ),
                                        )}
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

AccountingExportPage.layout = {
    breadcrumbs: [{ title: 'Accounting Export', href: '/reports/export' }],
};
