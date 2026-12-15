<?php

namespace App\Domain\Reporting\Services;

use App\Enums\AccountingExportFormat;
use App\Enums\InvoiceMatchStatus;
use App\Models\Organization;
use App\Models\VendorInvoice;
use Illuminate\Database\Eloquent\Collection;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AccountingExportService
{
    /**
     * @param  array{
     *     date_from?: string|null,
     *     date_to?: string|null,
     *     match_scope?: string|null,
     *     pay_stat?: string|null
     * }  $filters
     * @return Collection<int, VendorInvoice>
     */
    public function queryInvoices(Organization $organization, array $filters): Collection
    {
        $query = VendorInvoice::forOrganization($organization->id)
            ->with([
                'vendor:id,code,name,pay_days',
                'purchaseOrder:id,po_no,dept_id,pay_days,tax_pct',
                'purchaseOrder.department:id,code,name',
                'items',
            ])
            ->orderBy('inv_dt')
            ->orderBy('id');

        $dateFrom = $filters['date_from'] ?? null;
        if (is_string($dateFrom) && trim($dateFrom) !== '') {
            $query->whereDate('inv_dt', '>=', trim($dateFrom));
        }

        $dateTo = $filters['date_to'] ?? null;
        if (is_string($dateTo) && trim($dateTo) !== '') {
            $query->whereDate('inv_dt', '<=', trim($dateTo));
        }

        $matchScope = $filters['match_scope'] ?? 'matched_only';
        if ($matchScope !== 'all') {
            $query->whereIn('match_stat', [
                InvoiceMatchStatus::Matched,
                InvoiceMatchStatus::OverrideApproved,
            ]);
        }

        $payStat = $filters['pay_stat'] ?? 'all';
        if (in_array($payStat, ['unpaid', 'scheduled', 'paid'], true)) {
            $query->where('pay_stat', $payStat);
        }

        return $query->get();
    }

    /**
     * @param  array{
     *     date_from?: string|null,
     *     date_to?: string|null,
     *     match_scope?: string|null,
     *     pay_stat?: string|null
     * }  $filters
     * @return array{
     *     invoice_count: int,
     *     line_count: int,
     *     total_amount: float,
     *     headers: list<string>,
     *     sample_rows: list<list<string>>
     * }
     */
    public function buildPreview(
        Organization $organization,
        AccountingExportFormat $preset,
        array $filters,
    ): array {
        $invoices = $this->queryInvoices($organization, $filters);
        $rows = $this->buildRows($organization, $preset, $invoices);

        $totalAmount = 0.0;
        foreach ($invoices as $invoice) {
            $totalAmount += (float) $invoice->total_amt;
        }

        return [
            'invoice_count' => $invoices->count(),
            'line_count' => count($rows),
            'total_amount' => round($totalAmount, 2),
            'headers' => $preset->headers(),
            'sample_rows' => array_slice($rows, 0, 5),
        ];
    }

    /**
     * @param  array{
     *     date_from?: string|null,
     *     date_to?: string|null,
     *     match_scope?: string|null,
     *     pay_stat?: string|null
     * }  $filters
     */
    public function streamDownload(
        Organization $organization,
        AccountingExportFormat $preset,
        string $fileFormat,
        array $filters,
    ): StreamedResponse {
        $invoices = $this->queryInvoices($organization, $filters);
        $headers = $preset->headers();
        $rows = $this->buildRows($organization, $preset, $invoices);
        $dateStamp = now()->format('Ymd');

        if ($fileFormat === 'xls') {
            $filename = sprintf('pengadaan-%s-%s.xls', $preset->value, $dateStamp);
            $numericIndices = $preset->numericColumnIndices();

            return response()->streamDownload(function () use ($headers, $rows, $numericIndices, $preset): void {
                echo "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
                echo "<?mso-application progid=\"Excel.Sheet\"?>\n";
                echo '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"'
                    .' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">'."\n";
                echo '<Styles><Style ss:ID="hdr"><Font ss:Bold="1"/></Style></Styles>'."\n";
                echo '<Worksheet ss:Name="'.$this->escapeXml($preset->label()).'"><Table>'."\n";

                echo '<Row>';
                foreach ($headers as $heading) {
                    echo '<Cell ss:StyleID="hdr"><Data ss:Type="String">'
                        .$this->escapeXml($heading)
                        .'</Data></Cell>';
                }
                echo "</Row>\n";

                foreach ($rows as $row) {
                    echo '<Row>';
                    foreach ($row as $colIndex => $cellValue) {
                        $isNumeric = in_array($colIndex, $numericIndices, true) && is_numeric($cellValue);
                        if ($isNumeric) {
                            echo '<Cell><Data ss:Type="Number">'.$this->escapeXml($cellValue).'</Data></Cell>';
                        } else {
                            echo '<Cell><Data ss:Type="String">'.$this->escapeXml($cellValue).'</Data></Cell>';
                        }
                    }
                    echo "</Row>\n";
                }

                echo "</Table></Worksheet></Workbook>\n";
            }, $filename, [
                'Content-Type' => 'application/vnd.ms-excel; charset=UTF-8',
                'X-Content-Type-Options' => 'nosniff',
                'Cache-Control' => 'private, no-store',
            ]);
        }

        $filename = sprintf('pengadaan-%s-%s.csv', $preset->value, $dateStamp);

        return response()->streamDownload(function () use ($headers, $rows): void {
            $handle = fopen('php://output', 'wb');
            if ($handle === false) {
                return;
            }

            // UTF-8 BOM so Microsoft Excel on Windows displays Indonesian characters cleanly.
            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, $headers);

            foreach ($rows as $row) {
                fputcsv($handle, $row);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ]);
    }

    /**
     * Neutralize spreadsheet formula injection payloads (=, +, -, @, tab, CR) on text cells.
     */
    public function sanitizeTextCell(string $value): string
    {
        $trimmedLeft = ltrim($value, ' ');
        if ($trimmedLeft === '') {
            return '';
        }

        $firstChar = $trimmedLeft[0];
        if (in_array($firstChar, ['=', '+', '-', '@', "\t", "\r"], true)) {
            return "'".$value;
        }

        return $value;
    }

    /**
     * @param  Collection<int, VendorInvoice>  $invoices
     * @return list<list<string>>
     */
    private function buildRows(
        Organization $organization,
        AccountingExportFormat $preset,
        Collection $invoices,
    ): array {
        $rows = [];
        $taxLabel = $organization->tax_lbl !== '' ? $organization->tax_lbl : 'PPN';

        foreach ($invoices as $invoice) {
            $vendorCode = $invoice->vendor !== null ? $invoice->vendor->code : '-';
            $vendorName = $invoice->vendor !== null ? $invoice->vendor->name : '-';
            $poNumber = $invoice->purchaseOrder !== null ? $invoice->purchaseOrder->po_no : '-';
            $deptLabel = $invoice->purchaseOrder !== null && $invoice->purchaseOrder->department !== null
                ? "{$invoice->purchaseOrder->department->code} - {$invoice->purchaseOrder->department->name}"
                : '-';
            $payDays = $invoice->purchaseOrder !== null
                ? $invoice->purchaseOrder->pay_days
                : ($invoice->vendor !== null ? $invoice->vendor->pay_days : 0);
            $taxPct = $invoice->purchaseOrder !== null
                ? (float) $invoice->purchaseOrder->tax_pct
                : (float) $organization->tax_pct;

            $invDate = $invoice->inv_dt->toDateString();
            $dueDate = $invoice->due_dt !== null ? $invoice->due_dt->toDateString() : $invDate;
            $taxName = $taxPct > 0.0 ? sprintf('%s %s%%', $taxLabel, rtrim(rtrim(number_format($taxPct, 2, '.', ''), '0'), '.')) : 'No Tax';

            $lineItems = $invoice->items->isNotEmpty()
                ? $invoice->items->all()
                : [null];

            foreach ($lineItems as $item) {
                $itemName = $item !== null ? $item->item_name : "Invoice {$invoice->inv_no}";
                $qty = $item !== null ? round((float) $item->qty_bill, 4) : 1.0;
                $unitPrice = $item !== null ? round((float) $item->unit_price, 2) : round((float) $invoice->subtotal, 2);
                $lineSubtotal = $item !== null ? round((float) $item->line_total, 2) : round((float) $invoice->subtotal, 2);
                $lineTax = round($lineSubtotal * ($taxPct / 100), 2);
                $lineTotal = round($lineSubtotal + $lineTax, 2);

                $rows[] = match ($preset) {
                    AccountingExportFormat::Accurate => [
                        $this->sanitizeTextCell($invoice->inv_no),
                        $invDate,
                        $dueDate,
                        $this->sanitizeTextCell($vendorCode),
                        $this->sanitizeTextCell($vendorName),
                        $this->sanitizeTextCell($poNumber),
                        $this->sanitizeTextCell($deptLabel),
                        $this->sanitizeTextCell($itemName),
                        number_format($qty, 2, '.', ''),
                        number_format($unitPrice, 2, '.', ''),
                        number_format($lineTax, 2, '.', ''),
                        number_format($lineTotal, 2, '.', ''),
                        $invoice->currency,
                        $invoice->match_stat->value,
                        $invoice->pay_stat->value,
                    ],
                    AccountingExportFormat::Jurnal => [
                        $this->sanitizeTextCell($invoice->inv_no),
                        $this->sanitizeTextCell($vendorName),
                        $invDate,
                        $dueDate,
                        $this->sanitizeTextCell($deptLabel),
                        $this->sanitizeTextCell($itemName),
                        number_format($qty, 2, '.', ''),
                        number_format($unitPrice, 2, '.', ''),
                        $this->sanitizeTextCell($taxName),
                        number_format($lineTotal, 2, '.', ''),
                        $this->sanitizeTextCell($poNumber),
                        $this->sanitizeTextCell("Match: {$invoice->match_stat->value} | Pay: {$invoice->pay_stat->value}"),
                    ],
                    AccountingExportFormat::Xero => [
                        $this->sanitizeTextCell($vendorName),
                        $this->sanitizeTextCell($invoice->inv_no),
                        $invDate,
                        $dueDate,
                        $this->sanitizeTextCell($poNumber),
                        $this->sanitizeTextCell($itemName),
                        number_format($qty, 2, '.', ''),
                        number_format($unitPrice, 2, '.', ''),
                        '500',
                        $this->sanitizeTextCell($taxName),
                        $invoice->currency,
                        number_format($lineTotal, 2, '.', ''),
                    ],
                    AccountingExportFormat::QuickBooks => [
                        $this->sanitizeTextCell($invoice->inv_no),
                        $this->sanitizeTextCell($vendorName),
                        $invDate,
                        $dueDate,
                        "Net {$payDays}",
                        $this->sanitizeTextCell($deptLabel),
                        $this->sanitizeTextCell($itemName),
                        number_format($lineSubtotal, 2, '.', ''),
                        number_format($lineTax, 2, '.', ''),
                        $invoice->currency,
                        $this->sanitizeTextCell("PO {$poNumber} ({$invoice->pay_stat->value})"),
                    ],
                };
            }
        }

        return $rows;
    }

    private function escapeXml(string $value): string
    {
        return htmlspecialchars($value, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    }
}
