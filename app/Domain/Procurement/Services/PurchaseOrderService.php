<?php

namespace App\Domain\Procurement\Services;

use App\Enums\InvoiceMatchStatus;
use App\Enums\MediaPreset;
use App\Enums\PaymentStatus;
use App\Enums\PurchaseOrderStatus;
use App\Enums\PurchaseRequestStatus;
use App\Models\Organization;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\PurchaseRequest;
use App\Models\User;
use App\Models\Vendor;
use App\Models\VendorInvoice;
use App\Models\VendorInvoiceItem;
use App\Support\AuditLogger;
use App\Support\Media\ImageOptimizationService;
use App\Support\SequenceService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use InvalidArgumentException;

class PurchaseOrderService
{
    public const int MAX_PDF_BYTES = 10_485_760; // 10 MB

    public function __construct(
        private readonly SequenceService $sequenceService,
        private readonly PurchaseOrderPdfService $pdfService,
        private readonly MagicLinkService $magicLinks,
        private readonly VendorNotificationService $vendorNotifications,
        private readonly ImageOptimizationService $imageOptimizer,
    ) {}

    /**
     * @param  array{
     *     vendor_id?: int|null,
     *     pay_days?: int|null,
     *     ship_addr?: string|null,
     *     notes?: string|null,
     *     item_prices?: array<int, float>
     * }|null  $overrides
     *
     * @throws InvalidArgumentException
     */
    public function issueFromApprovedPr(
        PurchaseRequest $purchaseRequest,
        Organization $organization,
        User $actor,
        ?array $overrides = null,
    ): PurchaseOrder {
        $po = DB::transaction(function () use ($purchaseRequest, $organization, $actor, $overrides): PurchaseOrder {
            /** @var PurchaseRequest $lockedPr */
            $lockedPr = PurchaseRequest::forOrganization($organization->id)
                ->with('items')
                ->whereKey($purchaseRequest->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedPr->status !== PurchaseRequestStatus::Approved) {
                throw new InvalidArgumentException('Only fully approved purchase requests can be converted to a purchase order.');
            }

            if (PurchaseOrder::forOrganization($organization->id)->where('pr_id', $lockedPr->id)->exists()) {
                throw new InvalidArgumentException('A purchase order has already been issued for this purchase request.');
            }

            $vendorId = $overrides['vendor_id'] ?? $lockedPr->vendor_id;
            if ($vendorId === null) {
                throw new InvalidArgumentException('A vendor must be selected before issuing a purchase order.');
            }

            /** @var Vendor $vendor */
            $vendor = Vendor::forOrganization($organization->id)
                ->whereKey($vendorId)
                ->firstOrFail();

            $priceOverrides = $overrides['item_prices'] ?? [];
            $subtotal = 0.0;
            $preparedItems = [];

            foreach ($lockedPr->items as $prItem) {
                $qty = round((float) $prItem->qty, 4);
                $unitPrice = array_key_exists($prItem->id, $priceOverrides)
                    ? round(max(0.0, (float) $priceOverrides[$prItem->id]), 2)
                    : round((float) $prItem->unit_price, 2);
                $lineTotal = round($qty * $unitPrice, 2);
                $subtotal += $lineTotal;

                $preparedItems[] = [
                    'item_id' => $prItem->item_id,
                    'item_name' => $prItem->item_name,
                    'desc' => $prItem->desc,
                    'unit' => $prItem->unit,
                    'qty_ord' => $qty,
                    'unit_price' => $unitPrice,
                    'line_total' => $lineTotal,
                ];
            }

            $subtotal = round($subtotal, 2);
            $taxPct = round((float) $lockedPr->tax_pct, 2);
            $taxAmt = round($subtotal * ($taxPct / 100), 2);
            $totalAmt = round($subtotal + $taxAmt, 2);

            $payDays = isset($overrides['pay_days'])
                ? max(0, (int) $overrides['pay_days'])
                : max(0, $vendor->pay_days);

            $shipAddr = isset($overrides['ship_addr']) && trim($overrides['ship_addr']) !== ''
                ? trim($overrides['ship_addr'])
                : null;
            $notes = isset($overrides['notes']) && trim($overrides['notes']) !== ''
                ? trim($overrides['notes'])
                : $lockedPr->reason;

            $poNumber = $this->sequenceService->nextPoNumber($organization);

            $purchaseOrder = PurchaseOrder::withoutTenantScope()->create([
                'org_id' => $organization->id,
                'po_no' => $poNumber,
                'pr_id' => $lockedPr->id,
                'vendor_id' => $vendor->id,
                'dept_id' => $lockedPr->dept_id,
                'issuer_uid' => $actor->id,
                'buy_type' => $lockedPr->buy_type,
                'currency' => $lockedPr->currency,
                'subtotal' => $subtotal,
                'tax_pct' => $taxPct,
                'tax_amt' => $taxAmt,
                'total_amt' => $totalAmt,
                'pay_days' => $payDays,
                'ship_addr' => $shipAddr,
                'notes' => $notes,
                'status' => PurchaseOrderStatus::Issued,
            ]);

            foreach ($preparedItems as $itemData) {
                PurchaseOrderItem::query()->create([
                    'po_id' => $purchaseOrder->id,
                    'item_id' => $itemData['item_id'],
                    'item_name' => $itemData['item_name'],
                    'desc' => $itemData['desc'],
                    'unit' => $itemData['unit'],
                    'qty_ord' => $itemData['qty_ord'],
                    'qty_rcv' => 0,
                    'unit_price' => $itemData['unit_price'],
                    'line_total' => $itemData['line_total'],
                ]);
            }

            $lockedPr->update([
                'vendor_id' => $vendor->id,
                'status' => PurchaseRequestStatus::ConvertedToPo,
            ]);

            AuditLogger::record(
                event: 'po.issued',
                auditable: $purchaseOrder,
                actor: $actor,
                newValues: [
                    'po_no' => $purchaseOrder->po_no,
                    'pr_no' => $lockedPr->pr_no,
                    'vendor_id' => $vendor->id,
                    'total_amt' => (float) $purchaseOrder->total_amt,
                ],
                orgId: $organization->id,
            );

            return $purchaseOrder;
        });

        $this->pdfService->generateAndStore($po, $organization);

        return $po->fresh() ?? $po;
    }

    /**
     * @param  array{ship_addr?: string|null, pay_days?: int|null, notes?: string|null}|null  $updates
     * @return array{po: PurchaseOrder, vendorUrl: string}
     *
     * @throws InvalidArgumentException
     */
    public function sendToVendor(
        PurchaseOrder $purchaseOrder,
        Organization $organization,
        User $actor,
        ?array $updates = null,
    ): array {
        /** @var array{po: PurchaseOrder, vendor: Vendor, plainToken: string} $outcome */
        $outcome = DB::transaction(function () use ($purchaseOrder, $organization, $actor, $updates): array {
            /** @var PurchaseOrder $locked */
            $locked = PurchaseOrder::forOrganization($organization->id)
                ->with('vendor')
                ->whereKey($purchaseOrder->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (in_array($locked->status, [PurchaseOrderStatus::Cancelled, PurchaseOrderStatus::Closed], true)) {
                throw new InvalidArgumentException('Cannot send a cancelled or closed purchase order.');
            }

            /** @var Vendor $vendor */
            $vendor = $locked->vendor ?? Vendor::forOrganization($organization->id)->findOrFail($locked->vendor_id);

            $updateAttributes = [];
            if ($updates !== null) {
                if (array_key_exists('ship_addr', $updates)) {
                    $updateAttributes['ship_addr'] = $updates['ship_addr'] !== null && trim($updates['ship_addr']) !== ''
                        ? trim($updates['ship_addr'])
                        : null;
                }
                if (isset($updates['pay_days'])) {
                    $updateAttributes['pay_days'] = max(0, (int) $updates['pay_days']);
                }
                if (array_key_exists('notes', $updates)) {
                    $updateAttributes['notes'] = $updates['notes'] !== null && trim($updates['notes']) !== ''
                        ? trim($updates['notes'])
                        : null;
                }
            }

            if ($locked->status === PurchaseOrderStatus::Issued) {
                $updateAttributes['status'] = PurchaseOrderStatus::Sent;
            }
            $updateAttributes['sent_at'] = now();

            $locked->update($updateAttributes);

            $plainToken = $this->magicLinks->issueForVendorPo($locked, $organization);

            AuditLogger::record(
                event: 'po.sent',
                auditable: $locked,
                actor: $actor,
                newValues: [
                    'po_no' => $locked->po_no,
                    'vendor_id' => $vendor->id,
                    'status' => $locked->status->value,
                ],
                orgId: $organization->id,
            );

            return [
                'po' => $locked,
                'vendor' => $vendor,
                'plainToken' => $plainToken,
            ];
        });

        $vendorUrl = route('vendor-portal.show', ['token' => $outcome['plainToken']]);

        // Regenerate PDF with latest shipping address, terms, and live verification URL QR.
        $this->pdfService->generateAndStore($outcome['po'], $organization, $vendorUrl);

        $this->vendorNotifications->dispatchPurchaseOrder(
            organization: $organization,
            purchaseOrder: $outcome['po']->fresh() ?? $outcome['po'],
            vendor: $outcome['vendor'],
            plainToken: $outcome['plainToken'],
        );

        return [
            'po' => $outcome['po']->fresh() ?? $outcome['po'],
            'vendorUrl' => $vendorUrl,
        ];
    }

    /**
     * @throws InvalidArgumentException
     */
    public function confirmByVendor(
        PurchaseOrder $purchaseOrder,
        string $etaDate,
        ?string $note,
        ?string $ipAddress = null,
    ): PurchaseOrder {
        return DB::transaction(function () use ($purchaseOrder, $etaDate, $note, $ipAddress): PurchaseOrder {
            /** @var PurchaseOrder $locked */
            $locked = PurchaseOrder::withoutTenantScope()
                ->with('vendor')
                ->whereKey($purchaseOrder->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (in_array($locked->status, [PurchaseOrderStatus::Cancelled, PurchaseOrderStatus::Closed], true)) {
                throw new InvalidArgumentException('This purchase order is no longer active.');
            }

            $nextStatus = in_array($locked->status, [PurchaseOrderStatus::Issued, PurchaseOrderStatus::Sent], true)
                ? PurchaseOrderStatus::VendorConfirmed
                : $locked->status;

            $locked->update([
                'v_conf_at' => now(),
                'v_eta_dt' => $etaDate,
                'v_note' => $note !== null && trim($note) !== '' ? trim($note) : null,
                'status' => $nextStatus,
            ]);

            $vendorName = $locked->vendor !== null ? $locked->vendor->name : 'Vendor';

            AuditLogger::record(
                event: 'po.vendor_confirmed',
                auditable: $locked,
                actorLabel: "{$vendorName} (Vendor Link)",
                newValues: [
                    'po_no' => $locked->po_no,
                    'v_eta_dt' => $etaDate,
                    'status' => $nextStatus->value,
                ],
                orgId: $locked->org_id,
                ipAddress: $ipAddress,
            );

            return $locked;
        });
    }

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
    public function submitVendorInvoice(
        PurchaseOrder $purchaseOrder,
        array $payload,
        UploadedFile $attachment,
        ?string $ipAddress = null,
    ): VendorInvoice {
        /** @var Organization $organization */
        $organization = Organization::query()->findOrFail($purchaseOrder->org_id);
        $storedPath = $this->storeInvoiceAttachment($attachment, $organization);

        return DB::transaction(function () use ($purchaseOrder, $organization, $payload, $storedPath, $ipAddress): VendorInvoice {
            /** @var PurchaseOrder $locked */
            $locked = PurchaseOrder::withoutTenantScope()
                ->with(['vendor', 'items'])
                ->whereKey($purchaseOrder->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (in_array($locked->status, [PurchaseOrderStatus::Cancelled, PurchaseOrderStatus::Closed], true)) {
                throw new InvalidArgumentException('Invoices cannot be uploaded for a cancelled or closed purchase order.');
            }

            $invoiceNo = trim($payload['inv_no']);
            $duplicate = VendorInvoice::forOrganization($organization->id)
                ->where('vendor_id', $locked->vendor_id)
                ->where('inv_no', $invoiceNo)
                ->exists();

            if ($duplicate) {
                throw new InvalidArgumentException('An invoice with this invoice number has already been uploaded for this vendor.');
            }

            $poItemsById = $locked->items->keyBy('id');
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
            $taxAmt = round($subtotal * ((float) $locked->tax_pct / 100), 2);
            $totalAmt = round($subtotal + $taxAmt, 2);

            $dueDate = isset($payload['due_dt']) && trim($payload['due_dt']) !== ''
                ? $payload['due_dt']
                : now()->parse($payload['inv_dt'])->addDays(max(0, $locked->pay_days))->toDateString();

            $invoice = VendorInvoice::withoutTenantScope()->create([
                'org_id' => $organization->id,
                'po_id' => $locked->id,
                'vendor_id' => $locked->vendor_id,
                'inv_no' => $invoiceNo,
                'inv_dt' => $payload['inv_dt'],
                'due_dt' => $dueDate,
                'currency' => $locked->currency,
                'subtotal' => $subtotal,
                'tax_amt' => $taxAmt,
                'total_amt' => $totalAmt,
                'file_path' => $storedPath,
                'src_type' => 'vendor_magic_link',
                'match_stat' => InvoiceMatchStatus::Pending,
                'pay_stat' => PaymentStatus::Unpaid,
            ]);

            foreach ($preparedLines as $lineData) {
                VendorInvoiceItem::query()->create([
                    'inv_id' => $invoice->id,
                    ...$lineData,
                ]);
            }

            $vendorName = $locked->vendor !== null ? $locked->vendor->name : 'Vendor';

            AuditLogger::record(
                event: 'invoice.uploaded_by_vendor',
                auditable: $invoice,
                actorLabel: "{$vendorName} (Vendor Link)",
                newValues: [
                    'po_no' => $locked->po_no,
                    'inv_no' => $invoice->inv_no,
                    'total_amt' => (float) $invoice->total_amt,
                ],
                orgId: $organization->id,
                ipAddress: $ipAddress,
            );

            return $invoice;
        });
    }

    /**
     * @throws InvalidArgumentException
     */
    public function cancel(
        PurchaseOrder $purchaseOrder,
        Organization $organization,
        User $actor,
    ): PurchaseOrder {
        return DB::transaction(function () use ($purchaseOrder, $organization, $actor): PurchaseOrder {
            /** @var PurchaseOrder $locked */
            $locked = PurchaseOrder::forOrganization($organization->id)
                ->withCount(['goodsReceipts', 'vendorInvoices'])
                ->whereKey($purchaseOrder->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (in_array($locked->status, [PurchaseOrderStatus::Closed, PurchaseOrderStatus::Cancelled], true)) {
                throw new InvalidArgumentException('Purchase order is already closed or cancelled.');
            }

            if ($locked->goods_receipts_count > 0 || $locked->vendor_invoices_count > 0) {
                throw new InvalidArgumentException('Cannot cancel a purchase order that already has goods receipts or invoices.');
            }

            $oldStatus = $locked->status->value;
            $locked->update(['status' => PurchaseOrderStatus::Cancelled]);

            $this->magicLinks->invalidateForPurchaseOrder($locked);
            $this->vendorNotifications->forgetDevVendorUrl($locked->id);

            AuditLogger::record(
                event: 'po.cancelled',
                auditable: $locked,
                actor: $actor,
                oldValues: ['status' => $oldStatus],
                newValues: ['status' => PurchaseOrderStatus::Cancelled->value],
                orgId: $organization->id,
            );

            return $locked;
        });
    }

    /**
     * @throws InvalidArgumentException
     */
    private function storeInvoiceAttachment(UploadedFile $file, Organization $organization): string
    {
        $realPath = $file->getRealPath();
        if ($realPath === false || ! is_file($realPath)) {
            throw new InvalidArgumentException('Uploaded invoice file is unreadable.');
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mimeType = $finfo->file($realPath);
        $detected = is_string($mimeType) ? $mimeType : '';

        if (in_array($detected, ['image/jpeg', 'image/png', 'image/webp'], true)) {
            $processed = $this->imageOptimizer->store($file, $organization->id, MediaPreset::Document);

            return $processed->path;
        }

        if ($detected === 'application/pdf') {
            $size = filesize($realPath);
            if ($size === false || $size <= 0 || $size > self::MAX_PDF_BYTES) {
                throw new InvalidArgumentException('Invoice PDF exceeds maximum allowed size (10 MB).');
            }

            $header = file_get_contents($realPath, false, null, 0, 5);
            if ($header !== '%PDF-') {
                throw new InvalidArgumentException('Invalid PDF file signature.');
            }

            $ulid = strtolower((string) Str::ulid());
            $path = sprintf('orgs/%d/invoice/%s.pdf', $organization->id, $ulid);
            $contents = file_get_contents($realPath);
            if ($contents === false) {
                throw new InvalidArgumentException('Unable to read uploaded PDF.');
            }

            Storage::disk('local')->put($path, $contents);

            return $path;
        }

        throw new InvalidArgumentException('Invoice attachment must be a valid PDF, JPG, PNG, or WebP file.');
    }
}
