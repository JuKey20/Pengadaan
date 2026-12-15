<?php

namespace App\Domain\Procurement\Services;

use App\Enums\InvoiceMatchStatus;
use App\Enums\PurchaseType;
use App\Models\Organization;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\VendorInvoice;
use App\Support\AuditLogger;

class InvoiceMatchService
{
    public function evaluate(VendorInvoice $invoice): VendorInvoice
    {
        if ($invoice->match_stat === InvoiceMatchStatus::OverrideApproved) {
            return $invoice;
        }

        $invoice->loadMissing([
            'items',
            'purchaseOrder' => static fn ($q) => $q->withoutTenantScope()->with('items'),
        ]);

        $po = $invoice->purchaseOrder;
        if ($po === null) {
            return $invoice;
        }

        /** @var Organization $organization */
        $organization = Organization::query()->findOrFail($invoice->org_id);
        $tolerancePct = round(max(0.0, (float) $organization->tol_pct), 2);
        $isGoods = $po->buy_type === PurchaseType::Goods;

        $poItemsById = $po->items->keyBy('id');
        /** @var list<string> $issues */
        $issues = [];
        /** @var list<array<string, mixed>> $lineReports */
        $lineReports = [];

        if (! $isGoods && $po->svc_ok_at === null) {
            $issues[] = 'service_not_confirmed';
        }

        foreach ($invoice->items as $invItem) {
            /** @var PurchaseOrderItem|null $poItem */
            $poItem = $invItem->po_item_id !== null ? $poItemsById->get($invItem->po_item_id) : null;

            $billedQty = round((float) $invItem->qty_bill, 4);
            $billedPrice = round((float) $invItem->unit_price, 2);

            if ($poItem === null) {
                $issues[] = 'unmatched_po_item';
                $lineReports[] = [
                    'item_name' => $invItem->item_name,
                    'ordered_qty' => 0.0,
                    'received_qty' => 0.0,
                    'billed_qty' => $billedQty,
                    'po_price' => 0.0,
                    'inv_price' => $billedPrice,
                    'price_variance_pct' => 100.0,
                    'line_issues' => ['unmatched_po_item'],
                ];

                continue;
            }

            $orderedQty = round((float) $poItem->qty_ord, 4);
            $receivedQty = round((float) $poItem->qty_rcv, 4);
            $poPrice = round((float) $poItem->unit_price, 2);

            /** @var list<string> $lineIssues */
            $lineIssues = [];

            if ($billedQty > $orderedQty + 0.0001) {
                $lineIssues[] = 'qty_exceeds_po';
            }

            if ($isGoods && $billedQty > $receivedQty + 0.0001) {
                $lineIssues[] = 'qty_overbilled';
            }

            $priceVariancePct = 0.0;
            if ($billedPrice > $poPrice) {
                $priceVariancePct = $poPrice > 0.0
                    ? round((($billedPrice - $poPrice) / $poPrice) * 100, 2)
                    : 100.0;

                if ($priceVariancePct > $tolerancePct) {
                    $lineIssues[] = 'price_mismatch';
                }
            }

            foreach ($lineIssues as $code) {
                if (! in_array($code, $issues, true)) {
                    $issues[] = $code;
                }
            }

            $lineReports[] = [
                'po_item_id' => $poItem->id,
                'item_name' => $invItem->item_name,
                'ordered_qty' => $orderedQty,
                'received_qty' => $receivedQty,
                'billed_qty' => $billedQty,
                'po_price' => $poPrice,
                'inv_price' => $billedPrice,
                'price_variance_pct' => $priceVariancePct,
                'line_issues' => $lineIssues,
            ];
        }

        $previousStatus = $invoice->match_stat;
        $nextStatus = $issues === []
            ? InvoiceMatchStatus::Matched
            : InvoiceMatchStatus::VarianceDetected;

        $invoice->update([
            'match_stat' => $nextStatus,
            'match_json' => [
                'mode' => $isGoods ? '3_way' : '2_way',
                'tolerance_pct' => $tolerancePct,
                'service_confirmed' => $po->svc_ok_at !== null,
                'issues' => $issues,
                'lines' => $lineReports,
                'evaluated_at' => now()->toIso8601String(),
            ],
        ]);

        if ($previousStatus !== $nextStatus) {
            AuditLogger::record(
                event: $nextStatus === InvoiceMatchStatus::Matched
                    ? 'invoice.matched'
                    : 'invoice.variance_detected',
                auditable: $invoice,
                actorLabel: 'Match Engine',
                oldValues: ['match_stat' => $previousStatus->value],
                newValues: [
                    'match_stat' => $nextStatus->value,
                    'issues' => $issues,
                ],
                orgId: $invoice->org_id,
            );
        }

        return $invoice->fresh() ?? $invoice;
    }

    public function reEvaluateForPurchaseOrder(PurchaseOrder $purchaseOrder): void
    {
        $invoices = VendorInvoice::forOrganization($purchaseOrder->org_id)
            ->with('items')
            ->where('po_id', $purchaseOrder->id)
            ->whereIn('match_stat', [
                InvoiceMatchStatus::Pending,
                InvoiceMatchStatus::VarianceDetected,
            ])
            ->get();

        foreach ($invoices as $invoice) {
            $this->evaluate($invoice);
        }
    }
}
