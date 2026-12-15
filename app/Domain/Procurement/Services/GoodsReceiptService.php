<?php

namespace App\Domain\Procurement\Services;

use App\Enums\PaymentStatus;
use App\Enums\PurchaseOrderStatus;
use App\Enums\PurchaseType;
use App\Models\GoodsReceipt;
use App\Models\GoodsReceiptItem;
use App\Models\Organization;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\User;
use App\Models\VendorInvoice;
use App\Support\AuditLogger;
use App\Support\Media\ImageOptimizationService;
use App\Support\SequenceService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class GoodsReceiptService
{
    public function __construct(
        private readonly SequenceService $sequenceService,
        private readonly ImageOptimizationService $imageOptimizer,
        private readonly InvoiceMatchService $invoiceMatcher,
        private readonly MagicLinkService $magicLinks,
        private readonly VendorNotificationService $vendorNotifications,
    ) {}

    /**
     * @param  array{
     *     rcv_at?: string|null,
     *     sj_no?: string|null,
     *     notes?: string|null,
     *     items: list<array{po_item_id: int, qty_rcv: float, cond_note?: string|null}>
     * }  $payload
     *
     * @throws InvalidArgumentException
     */
    public function recordReceipt(
        PurchaseOrder $purchaseOrder,
        Organization $organization,
        User $receiver,
        array $payload,
        ?UploadedFile $attachment = null,
    ): GoodsReceipt {
        if ($purchaseOrder->buy_type !== PurchaseType::Goods) {
            throw new InvalidArgumentException('Goods receipts can only be recorded for physical goods purchase orders.');
        }

        $storedFilePath = $attachment !== null
            ? $this->imageOptimizer->storeDocumentOrPdf($attachment, $organization->id, 'grn')
            : null;

        $grn = DB::transaction(function () use ($purchaseOrder, $organization, $receiver, $payload, $storedFilePath): GoodsReceipt {
            /** @var PurchaseOrder $lockedPo */
            $lockedPo = PurchaseOrder::forOrganization($organization->id)
                ->with('items')
                ->whereKey($purchaseOrder->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (in_array($lockedPo->status, [PurchaseOrderStatus::Closed, PurchaseOrderStatus::Cancelled], true)) {
                throw new InvalidArgumentException('Cannot record goods receipt for a closed or cancelled purchase order.');
            }

            $poItemsById = $lockedPo->items->keyBy('id');
            $validLines = [];

            foreach ($payload['items'] as $line) {
                $qtyRcv = round((float) $line['qty_rcv'], 4);
                if ($qtyRcv <= 0.0) {
                    continue;
                }

                /** @var PurchaseOrderItem|null $poItem */
                $poItem = $poItemsById->get($line['po_item_id']);
                if ($poItem === null) {
                    throw new InvalidArgumentException('Goods receipt item does not belong to this purchase order.');
                }

                $remaining = round((float) $poItem->qty_ord - (float) $poItem->qty_rcv, 4);
                if ($qtyRcv > $remaining + 0.0001) {
                    throw new InvalidArgumentException(
                        sprintf('Received quantity for %s exceeds remaining PO quantity (%.2f).', $poItem->item_name, max(0.0, $remaining))
                    );
                }

                $validLines[] = [
                    'po_item' => $poItem,
                    'qty_rcv' => $qtyRcv,
                    'cond_note' => isset($line['cond_note']) && trim($line['cond_note']) !== ''
                        ? trim($line['cond_note'])
                        : null,
                ];
            }

            if ($validLines === []) {
                throw new InvalidArgumentException('Enter a positive received quantity for at least one item.');
            }

            $grnNumber = $this->sequenceService->nextGrnNumber($organization);

            $goodsReceipt = GoodsReceipt::withoutTenantScope()->create([
                'org_id' => $organization->id,
                'grn_no' => $grnNumber,
                'po_id' => $lockedPo->id,
                'rcv_uid' => $receiver->id,
                'rcv_at' => isset($payload['rcv_at']) && trim($payload['rcv_at']) !== ''
                    ? now()->parse($payload['rcv_at'])
                    : now(),
                'sj_no' => isset($payload['sj_no']) && trim($payload['sj_no']) !== ''
                    ? trim($payload['sj_no'])
                    : null,
                'file_path' => $storedFilePath,
                'notes' => isset($payload['notes']) && trim($payload['notes']) !== ''
                    ? trim($payload['notes'])
                    : null,
            ]);

            foreach ($validLines as $entry) {
                /** @var PurchaseOrderItem $poItem */
                $poItem = $entry['po_item'];
                GoodsReceiptItem::query()->create([
                    'grn_id' => $goodsReceipt->id,
                    'po_item_id' => $poItem->id,
                    'qty_rcv' => $entry['qty_rcv'],
                    'cond_note' => $entry['cond_note'],
                ]);

                $newTotalReceived = round((float) $poItem->qty_rcv + $entry['qty_rcv'], 4);
                $poItem->update(['qty_rcv' => $newTotalReceived]);
            }

            $lockedPo->load('items');
            $allReceived = true;
            foreach ($lockedPo->items as $item) {
                if ((float) $item->qty_rcv + 0.0001 < (float) $item->qty_ord) {
                    $allReceived = false;
                    break;
                }
            }

            $nextPoStatus = $allReceived
                ? PurchaseOrderStatus::Received
                : PurchaseOrderStatus::PartiallyReceived;

            $lockedPo->update(['status' => $nextPoStatus]);

            AuditLogger::record(
                event: 'grn.recorded',
                auditable: $goodsReceipt,
                actor: $receiver,
                newValues: [
                    'grn_no' => $goodsReceipt->grn_no,
                    'po_no' => $lockedPo->po_no,
                    'po_status' => $nextPoStatus->value,
                    'sj_no' => $goodsReceipt->sj_no,
                ],
                orgId: $organization->id,
            );

            return $goodsReceipt;
        });

        $freshPo = $purchaseOrder->fresh();
        if ($freshPo !== null) {
            $this->invoiceMatcher->reEvaluateForPurchaseOrder($freshPo);
            $this->tryAutoClosePo($freshPo, $organization);
        }

        return $grn;
    }

    /**
     * @throws InvalidArgumentException
     */
    public function confirmServiceCompletion(
        PurchaseOrder $purchaseOrder,
        Organization $organization,
        User $actor,
        ?string $note = null,
    ): PurchaseOrder {
        if ($purchaseOrder->buy_type !== PurchaseType::Service) {
            throw new InvalidArgumentException('Service completion confirmation is only valid for service purchase orders.');
        }

        $updatedPo = DB::transaction(function () use ($purchaseOrder, $organization, $actor, $note): PurchaseOrder {
            /** @var PurchaseOrder $lockedPo */
            $lockedPo = PurchaseOrder::forOrganization($organization->id)
                ->whereKey($purchaseOrder->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (in_array($lockedPo->status, [PurchaseOrderStatus::Closed, PurchaseOrderStatus::Cancelled], true)) {
                throw new InvalidArgumentException('Cannot confirm service completion on a closed or cancelled purchase order.');
            }

            $lockedPo->update([
                'svc_ok_at' => now(),
                'svc_ok_uid' => $actor->id,
                'svc_note' => $note !== null && trim($note) !== '' ? trim($note) : null,
                'status' => PurchaseOrderStatus::Received,
            ]);

            AuditLogger::record(
                event: 'po.service_confirmed',
                auditable: $lockedPo,
                actor: $actor,
                newValues: [
                    'po_no' => $lockedPo->po_no,
                    'status' => PurchaseOrderStatus::Received->value,
                ],
                orgId: $organization->id,
            );

            return $lockedPo;
        });

        $this->invoiceMatcher->reEvaluateForPurchaseOrder($updatedPo);
        $this->tryAutoClosePo($updatedPo, $organization);

        return $updatedPo->fresh() ?? $updatedPo;
    }

    public function tryAutoClosePo(PurchaseOrder $purchaseOrder, Organization $organization): bool
    {
        return DB::transaction(function () use ($purchaseOrder, $organization): bool {
            /** @var PurchaseOrder $lockedPo */
            $lockedPo = PurchaseOrder::forOrganization($organization->id)
                ->whereKey($purchaseOrder->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedPo->status !== PurchaseOrderStatus::Received) {
                return false;
            }

            $totalInvoices = VendorInvoice::forOrganization($organization->id)
                ->where('po_id', $lockedPo->id)
                ->count();

            if ($totalInvoices === 0) {
                return false;
            }

            $unpaidInvoices = VendorInvoice::forOrganization($organization->id)
                ->where('po_id', $lockedPo->id)
                ->where('pay_stat', '!=', PaymentStatus::Paid)
                ->exists();

            if ($unpaidInvoices) {
                return false;
            }

            $lockedPo->update(['status' => PurchaseOrderStatus::Closed]);
            $this->magicLinks->invalidateForPurchaseOrder($lockedPo);
            $this->vendorNotifications->forgetDevVendorUrl($lockedPo->id);

            AuditLogger::record(
                event: 'po.closed',
                auditable: $lockedPo,
                actorLabel: 'System Auto-Close',
                newValues: [
                    'po_no' => $lockedPo->po_no,
                    'status' => PurchaseOrderStatus::Closed->value,
                ],
                orgId: $organization->id,
            );

            return true;
        });
    }
}
