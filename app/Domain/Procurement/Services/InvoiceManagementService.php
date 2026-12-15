<?php

namespace App\Domain\Procurement\Services;

use App\Enums\InvoiceMatchStatus;
use App\Enums\PaymentStatus;
use App\Enums\PurchaseOrderStatus;
use App\Models\Organization;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\User;
use App\Models\VendorInvoice;
use App\Models\VendorInvoiceItem;
use App\Support\AuditLogger;
use App\Support\Media\ImageOptimizationService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class InvoiceManagementService
{
    public function __construct(
        private readonly ImageOptimizationService $imageOptimizer,
        private readonly InvoiceMatchService $invoiceMatcher,
        private readonly GoodsReceiptService $goodsReceipts,
    ) {}

    /**
     * @param  array{
     *     inv_no: string,
     *     inv_dt: string,
     *     due_dt?: string|null,
     *     items: list<array{po_item_id: int, qty_bill: float, unit_price: float}>
     * }  $payload
     *
     * @throws InvalidArgumentException
     */
    public function createManualInvoice(
        PurchaseOrder $purchaseOrder,
        Organization $organization,
        User $actor,
        array $payload,
        ?UploadedFile $attachment = null,
    ): VendorInvoice {
        $storedPath = $attachment !== null
            ? $this->imageOptimizer->storeDocumentOrPdf($attachment, $organization->id, 'invoice')
            : null;

        $invoice = DB::transaction(function () use ($purchaseOrder, $organization, $actor, $payload, $storedPath): VendorInvoice {
            /** @var PurchaseOrder $lockedPo */
            $lockedPo = PurchaseOrder::forOrganization($organization->id)
                ->with('items')
                ->whereKey($purchaseOrder->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (in_array($lockedPo->status, [PurchaseOrderStatus::Cancelled, PurchaseOrderStatus::Closed], true)) {
                throw new InvalidArgumentException('Cannot record an invoice for a cancelled or closed purchase order.');
            }

            $invoiceNo = trim($payload['inv_no']);
            $duplicate = VendorInvoice::forOrganization($organization->id)
                ->where('vendor_id', $lockedPo->vendor_id)
                ->where('inv_no', $invoiceNo)
                ->exists();

            if ($duplicate) {
                throw new InvalidArgumentException('An invoice with this invoice number already exists for this vendor.');
            }

            $poItemsById = $lockedPo->items->keyBy('id');
            $subtotal = 0.0;
            $preparedLines = [];

            foreach ($payload['items'] as $line) {
                /** @var PurchaseOrderItem|null $poItem */
                $poItem = $poItemsById->get($line['po_item_id']);
                if ($poItem === null) {
                    throw new InvalidArgumentException('Invoice line item does not belong to this purchase order.');
                }

                $qty = round(max(0.0001, $line['qty_bill']), 4);
                $price = round(max(0.0, $line['unit_price']), 2);
                $lineTotal = round($qty * $price, 2);
                $subtotal += $lineTotal;

                $preparedLines[] = [
                    'po_item_id' => $poItem->id,
                    'item_name' => $poItem->item_name,
                    'qty_bill' => $qty,
                    'unit_price' => $price,
                    'line_total' => $lineTotal,
                ];
            }

            $subtotal = round($subtotal, 2);
            $taxAmt = round($subtotal * ((float) $lockedPo->tax_pct / 100), 2);
            $totalAmt = round($subtotal + $taxAmt, 2);

            $dueDate = isset($payload['due_dt']) && trim($payload['due_dt']) !== ''
                ? $payload['due_dt']
                : now()->parse($payload['inv_dt'])->addDays(max(0, $lockedPo->pay_days))->toDateString();

            $created = VendorInvoice::withoutTenantScope()->create([
                'org_id' => $organization->id,
                'po_id' => $lockedPo->id,
                'vendor_id' => $lockedPo->vendor_id,
                'inv_no' => $invoiceNo,
                'inv_dt' => $payload['inv_dt'],
                'due_dt' => $dueDate,
                'currency' => $lockedPo->currency,
                'subtotal' => $subtotal,
                'tax_amt' => $taxAmt,
                'total_amt' => $totalAmt,
                'file_path' => $storedPath,
                'src_type' => 'manual_finance',
                'match_stat' => InvoiceMatchStatus::Pending,
                'pay_stat' => PaymentStatus::Unpaid,
            ]);

            foreach ($preparedLines as $lineData) {
                VendorInvoiceItem::query()->create([
                    'inv_id' => $created->id,
                    ...$lineData,
                ]);
            }

            AuditLogger::record(
                event: 'invoice.recorded_manual',
                auditable: $created,
                actor: $actor,
                newValues: [
                    'po_no' => $lockedPo->po_no,
                    'inv_no' => $created->inv_no,
                    'total_amt' => (float) $created->total_amt,
                ],
                orgId: $organization->id,
            );

            return $created;
        });

        return $this->invoiceMatcher->evaluate($invoice);
    }

    /**
     * @throws InvalidArgumentException
     */
    public function overrideVariance(
        VendorInvoice $invoice,
        Organization $organization,
        User $actor,
        string $reason,
    ): VendorInvoice {
        $cleanReason = trim($reason);
        if (strlen($cleanReason) < 5) {
            throw new InvalidArgumentException('Override reason must be at least 5 characters.');
        }

        return DB::transaction(function () use ($invoice, $organization, $actor, $cleanReason): VendorInvoice {
            /** @var VendorInvoice $locked */
            $locked = VendorInvoice::forOrganization($organization->id)
                ->whereKey($invoice->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->match_stat === InvoiceMatchStatus::Matched) {
                throw new InvalidArgumentException('Matched invoices do not require an override.');
            }

            $oldStatus = $locked->match_stat->value;

            $locked->update([
                'match_stat' => InvoiceMatchStatus::OverrideApproved,
                'ovr_note' => $cleanReason,
                'ovr_uid' => $actor->id,
            ]);

            AuditLogger::record(
                event: 'invoice.override_approved',
                auditable: $locked,
                actor: $actor,
                oldValues: ['match_stat' => $oldStatus],
                newValues: [
                    'match_stat' => InvoiceMatchStatus::OverrideApproved->value,
                    'ovr_note' => $cleanReason,
                ],
                orgId: $organization->id,
            );

            return $locked;
        });
    }

    /**
     * @throws InvalidArgumentException
     */
    public function updatePaymentStatus(
        VendorInvoice $invoice,
        Organization $organization,
        User $actor,
        PaymentStatus $nextStatus,
        ?UploadedFile $proofFile = null,
    ): VendorInvoice {
        $proofPath = $proofFile !== null
            ? $this->imageOptimizer->storeDocumentOrPdf($proofFile, $organization->id, 'payment')
            : null;

        $updated = DB::transaction(function () use ($invoice, $organization, $actor, $nextStatus, $proofPath): VendorInvoice {
            /** @var VendorInvoice $locked */
            $locked = VendorInvoice::forOrganization($organization->id)
                ->whereKey($invoice->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (! in_array($locked->match_stat, [InvoiceMatchStatus::Matched, InvoiceMatchStatus::OverrideApproved], true)) {
                throw new InvalidArgumentException('Payment status can only be updated once the invoice is Matched or Override Approved.');
            }

            $oldPayStatus = $locked->pay_stat->value;
            $oldProofPath = $locked->pay_file;

            $attributes = [
                'pay_stat' => $nextStatus,
            ];

            if ($nextStatus === PaymentStatus::Paid && $locked->paid_at === null) {
                $attributes['paid_at'] = now();
            }

            if ($proofPath !== null) {
                $attributes['pay_file'] = $proofPath;
            }

            $locked->update($attributes);

            if ($proofPath !== null && $oldProofPath !== null && $oldProofPath !== $proofPath) {
                $this->imageOptimizer->deleteMedia('local', $oldProofPath, $organization->id);
            }

            AuditLogger::record(
                event: $nextStatus === PaymentStatus::Paid ? 'invoice.paid' : 'invoice.payment_scheduled',
                auditable: $locked,
                actor: $actor,
                oldValues: ['pay_stat' => $oldPayStatus],
                newValues: [
                    'pay_stat' => $nextStatus->value,
                    'has_proof' => $locked->pay_file !== null,
                ],
                orgId: $organization->id,
            );

            return $locked;
        });

        if ($nextStatus === PaymentStatus::Paid) {
            $po = PurchaseOrder::forOrganization($organization->id)->find($updated->po_id);
            if ($po !== null) {
                $this->goodsReceipts->tryAutoClosePo($po, $organization);
            }
        }

        return $updated;
    }
}
