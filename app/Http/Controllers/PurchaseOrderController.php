<?php

namespace App\Http\Controllers;

use App\Domain\Procurement\Services\PurchaseOrderPdfService;
use App\Domain\Procurement\Services\PurchaseOrderService;
use App\Domain\Procurement\Services\VendorNotificationService;
use App\Enums\PurchaseOrderStatus;
use App\Enums\PurchaseRequestStatus;
use App\Enums\PurchaseType;
use App\Http\Requests\IssuePurchaseOrderRequest;
use App\Http\Requests\SendPurchaseOrderRequest;
use App\Models\Organization;
use App\Models\PurchaseOrder;
use App\Models\PurchaseRequest;
use App\Models\User;
use App\Models\Vendor;
use App\Support\TenantContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PurchaseOrderController extends Controller
{
    public function __construct(
        private readonly PurchaseOrderService $purchaseOrders,
        private readonly PurchaseOrderPdfService $pdfService,
        private readonly VendorNotificationService $vendorNotifications,
    ) {}

    public function index(Request $request, TenantContext $tenantContext): Response
    {
        $user = $request->user();
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($user === null || $organization === null || $role === null, 403);

        $accessibleIds = $user->accessibleDepartmentIds($organization);
        $statusFilter = $request->string('status')->trim()->value();
        $buyTypeFilter = $request->string('buy_type')->trim()->value();
        $search = $request->string('q')->trim()->value();

        $poQuery = PurchaseOrder::query()
            ->with([
                'vendor:id,code,name',
                'department:id,code,name',
                'purchaseRequest:id,ulid,pr_no',
            ])
            ->withCount('vendorInvoices');

        if ($accessibleIds !== null) {
            $poQuery->whereIn('dept_id', $accessibleIds);
        }

        if ($statusFilter !== '' && $statusFilter !== 'all') {
            $poQuery->where('status', $statusFilter);
        }

        if ($buyTypeFilter !== '' && in_array($buyTypeFilter, ['goods', 'service'], true)) {
            $poQuery->where('buy_type', $buyTypeFilter);
        }

        if ($search !== '') {
            $poQuery->where(static function ($q) use ($search): void {
                $q->where('po_no', 'like', "%{$search}%")
                    ->orWhereHas('vendor', static fn ($vq) => $vq->where('name', 'like', "%{$search}%"));
            });
        }

        $orders = array_values(
            $poQuery
                ->latest()
                ->limit(100)
                ->get()
                ->map(static fn (PurchaseOrder $po): array => [
                    'ulid' => $po->ulid,
                    'po_no' => $po->po_no,
                    'pr_no' => $po->purchaseRequest?->pr_no,
                    'pr_ulid' => $po->purchaseRequest?->ulid,
                    'vendor' => $po->vendor !== null ? $po->vendor->name : '-',
                    'department' => $po->department !== null
                        ? "{$po->department->code} · {$po->department->name}"
                        : '-',
                    'buy_type' => $po->buy_type->value,
                    'currency' => $po->currency,
                    'total_amt' => (float) $po->total_amt,
                    'status' => $po->status->value,
                    'v_eta_dt' => $po->v_eta_dt?->toDateString(),
                    'invoices_count' => $po->vendor_invoices_count,
                    'created_at' => $po->created_at?->toIso8601String(),
                ])
                ->all()
        );

        $approvedQueue = [];
        $vendors = [];

        if ($role->canManageFinance()) {
            $approvedQueue = array_values(
                PurchaseRequest::query()
                    ->with(['department:id,code,name', 'requester:id,name', 'items'])
                    ->where('status', PurchaseRequestStatus::Approved)
                    ->whereDoesntHave('purchaseOrder')
                    ->latest('aprv_at')
                    ->limit(30)
                    ->get()
                    ->map(static fn (PurchaseRequest $pr): array => [
                        'ulid' => $pr->ulid,
                        'pr_no' => $pr->pr_no,
                        'title' => $pr->title,
                        'buy_type' => $pr->buy_type->value,
                        'department' => $pr->department !== null ? $pr->department->name : '-',
                        'requester' => $pr->requester !== null ? $pr->requester->name : '-',
                        'currency' => $pr->currency,
                        'total_amt' => (float) $pr->total_amt,
                        'vendor_id' => $pr->vendor_id,
                    ])
                    ->all()
            );

            $vendors = array_values(
                Vendor::query()
                    ->where('is_active', true)
                    ->orderBy('name')
                    ->get(['id', 'code', 'name', 'pay_days'])
                    ->map(static fn (Vendor $vendor): array => [
                        'id' => $vendor->id,
                        'code' => $vendor->code,
                        'name' => $vendor->name,
                        'pay_days' => $vendor->pay_days,
                    ])
                    ->all()
            );
        }

        return Inertia::render('purchase-orders/index', [
            'purchaseOrders' => $orders,
            'approvedQueue' => $approvedQueue,
            'vendors' => $vendors,
            'canManageFinance' => $role->canManageFinance(),
            'filters' => [
                'status' => $statusFilter !== '' ? $statusFilter : 'all',
                'buy_type' => $buyTypeFilter !== '' ? $buyTypeFilter : 'all',
                'q' => $search,
            ],
        ]);
    }

    public function issueFromPr(
        IssuePurchaseOrderRequest $request,
        PurchaseRequest $purchaseRequest,
        TenantContext $tenantContext,
    ): RedirectResponse {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);
        abort_if($purchaseRequest->org_id !== $organization->id, 403);

        /** @var array<string, mixed> $validated */
        $validated = $request->validated();

        /** @var array<int, float> $itemPrices */
        $itemPrices = [];
        if (is_array($validated['item_prices'] ?? null)) {
            foreach ($validated['item_prices'] as $itemId => $price) {
                if (is_numeric($itemId) && is_numeric($price)) {
                    $itemPrices[(int) $itemId] = (float) $price;
                }
            }
        }

        try {
            $po = $this->purchaseOrders->issueFromApprovedPr($purchaseRequest, $organization, $user, [
                'vendor_id' => (int) $validated['vendor_id'],
                'pay_days' => isset($validated['pay_days']) && is_numeric($validated['pay_days'])
                    ? (int) $validated['pay_days']
                    : null,
                'ship_addr' => is_string($validated['ship_addr'] ?? null) ? $validated['ship_addr'] : null,
                'notes' => is_string($validated['notes'] ?? null) ? $validated['notes'] : null,
                'item_prices' => $itemPrices,
            ]);
        } catch (InvalidArgumentException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return to_route('purchase-orders.show', $po)
            ->with('success', __('app.po.issued_success'));
    }

    public function show(Request $request, PurchaseOrder $purchaseOrder, TenantContext $tenantContext): Response
    {
        $user = $request->user();
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($user === null || $organization === null || $role === null, 403);

        $this->authorizeReadAccess($purchaseOrder, $user, $organization);

        $purchaseOrder->load([
            'vendor',
            'department:id,code,name',
            'issuedBy:id,name',
            'serviceAcceptedBy:id,name',
            'purchaseRequest:id,ulid,pr_no,title',
            'items',
            'goodsReceipts' => static fn ($q) => $q
                ->with(['receivedBy:id,name', 'items.purchaseOrderItem:id,item_name,unit'])
                ->latest('rcv_at'),
            'vendorInvoices' => static fn ($q) => $q->latest(),
        ]);

        $canManageFinance = $role->canManageFinance();
        $isActiveOrder = ! in_array($purchaseOrder->status, [PurchaseOrderStatus::Cancelled, PurchaseOrderStatus::Closed], true);
        $isReceivableStatus = in_array($purchaseOrder->status, [
            PurchaseOrderStatus::Issued,
            PurchaseOrderStatus::Sent,
            PurchaseOrderStatus::VendorConfirmed,
            PurchaseOrderStatus::PartiallyReceived,
        ], true);

        $devVendorUrl = null;
        if (app()->environment(['local', 'testing']) && $canManageFinance && $isActiveOrder) {
            $devVendorUrl = $this->vendorNotifications->getDevVendorUrl($purchaseOrder->id);
        }

        return Inertia::render('purchase-orders/show', [
            'purchaseOrder' => [
                'ulid' => $purchaseOrder->ulid,
                'po_no' => $purchaseOrder->po_no,
                'buy_type' => $purchaseOrder->buy_type->value,
                'currency' => $purchaseOrder->currency,
                'subtotal' => (float) $purchaseOrder->subtotal,
                'tax_pct' => (float) $purchaseOrder->tax_pct,
                'tax_amt' => (float) $purchaseOrder->tax_amt,
                'total_amt' => (float) $purchaseOrder->total_amt,
                'pay_days' => $purchaseOrder->pay_days,
                'ship_addr' => $purchaseOrder->ship_addr ?? '',
                'notes' => $purchaseOrder->notes ?? '',
                'status' => $purchaseOrder->status->value,
                'sent_at' => $purchaseOrder->sent_at?->toIso8601String(),
                'v_conf_at' => $purchaseOrder->v_conf_at?->toIso8601String(),
                'v_eta_dt' => $purchaseOrder->v_eta_dt?->toDateString(),
                'v_note' => $purchaseOrder->v_note,
                'svc_ok_at' => $purchaseOrder->svc_ok_at?->toIso8601String(),
                'svc_ok_by' => $purchaseOrder->serviceAcceptedBy?->name,
                'svc_note' => $purchaseOrder->svc_note,
                'created_at' => $purchaseOrder->created_at?->toIso8601String(),
                'department' => $purchaseOrder->department !== null ? [
                    'code' => $purchaseOrder->department->code,
                    'name' => $purchaseOrder->department->name,
                ] : null,
                'vendor' => $purchaseOrder->vendor !== null ? [
                    'name' => $purchaseOrder->vendor->name,
                    'pic_name' => $purchaseOrder->vendor->pic_name,
                    'email' => $purchaseOrder->vendor->email,
                    'wa_phone' => $purchaseOrder->vendor->wa_phone,
                    'tax_id' => $purchaseOrder->vendor->tax_id,
                ] : null,
                'pr' => $purchaseOrder->purchaseRequest !== null ? [
                    'ulid' => $purchaseOrder->purchaseRequest->ulid,
                    'pr_no' => $purchaseOrder->purchaseRequest->pr_no,
                    'title' => $purchaseOrder->purchaseRequest->title,
                ] : null,
                'issued_by' => $purchaseOrder->issuedBy?->name,
                'items' => array_values(
                    $purchaseOrder->items->map(static fn ($item): array => [
                        'id' => $item->id,
                        'item_name' => $item->item_name,
                        'desc' => $item->desc,
                        'unit' => $item->unit,
                        'qty_ord' => (float) $item->qty_ord,
                        'qty_rcv' => (float) $item->qty_rcv,
                        'unit_price' => (float) $item->unit_price,
                        'line_total' => (float) $item->line_total,
                    ])->all()
                ),
                'goods_receipts' => array_values(
                    $purchaseOrder->goodsReceipts->map(static fn ($grn): array => [
                        'ulid' => $grn->ulid,
                        'grn_no' => $grn->grn_no,
                        'rcv_at' => $grn->rcv_at->toDateString(),
                        'receiver' => $grn->receivedBy !== null ? $grn->receivedBy->name : '-',
                        'sj_no' => $grn->sj_no,
                        'notes' => $grn->notes,
                        'file_url' => $grn->file_path !== null
                            ? route('media.grn-file', ['grnUlid' => $grn->ulid])
                            : null,
                        'items' => array_values(
                            $grn->items->map(static fn ($grnItem): array => [
                                'id' => $grnItem->id,
                                'item_name' => $grnItem->purchaseOrderItem !== null ? $grnItem->purchaseOrderItem->item_name : '-',
                                'unit' => $grnItem->purchaseOrderItem !== null ? $grnItem->purchaseOrderItem->unit : 'pcs',
                                'qty_rcv' => (float) $grnItem->qty_rcv,
                                'cond_note' => $grnItem->cond_note,
                            ])->all()
                        ),
                    ])->all()
                ),
                'invoices' => array_values(
                    $purchaseOrder->vendorInvoices->map(static fn ($inv): array => [
                        'ulid' => $inv->ulid,
                        'inv_no' => $inv->inv_no,
                        'inv_dt' => $inv->inv_dt->toDateString(),
                        'due_dt' => $inv->due_dt?->toDateString(),
                        'currency' => $inv->currency,
                        'total_amt' => (float) $inv->total_amt,
                        'match_stat' => $inv->match_stat->value,
                        'pay_stat' => $inv->pay_stat->value,
                        'file_url' => $inv->file_path !== null
                            ? route('media.invoice-file', ['invoiceUlid' => $inv->ulid])
                            : null,
                    ])->all()
                ),
            ],
            'pdfUrl' => route('purchase-orders.pdf', $purchaseOrder),
            'devVendorUrl' => $devVendorUrl,
            'canShowDevVendorLink' => app()->environment(['local', 'testing']) && $canManageFinance && $isActiveOrder,
            'abilities' => [
                'can_send' => $canManageFinance && $isActiveOrder,
                'can_cancel' => $canManageFinance && $isActiveOrder && $purchaseOrder->vendorInvoices->isEmpty() && $purchaseOrder->goodsReceipts->isEmpty(),
                'can_record_grn' => $purchaseOrder->buy_type === PurchaseType::Goods && $isReceivableStatus,
                'can_confirm_service' => $purchaseOrder->buy_type === PurchaseType::Service && $isReceivableStatus && $purchaseOrder->svc_ok_at === null,
            ],
        ]);
    }

    public function send(
        SendPurchaseOrderRequest $request,
        PurchaseOrder $purchaseOrder,
        TenantContext $tenantContext,
    ): RedirectResponse {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);
        abort_if($purchaseOrder->org_id !== $organization->id, 403);

        /** @var array<string, mixed> $validated */
        $validated = $request->validated();

        try {
            $this->purchaseOrders->sendToVendor($purchaseOrder, $organization, $user, [
                'ship_addr' => is_string($validated['ship_addr'] ?? null) ? $validated['ship_addr'] : null,
                'pay_days' => isset($validated['pay_days']) && is_numeric($validated['pay_days'])
                    ? (int) $validated['pay_days']
                    : null,
                'notes' => is_string($validated['notes'] ?? null) ? $validated['notes'] : null,
            ]);
        } catch (InvalidArgumentException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return back()->with('success', __('app.po.sent_success'));
    }

    public function downloadPdf(
        Request $request,
        PurchaseOrder $purchaseOrder,
        TenantContext $tenantContext,
    ): StreamedResponse {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);

        $this->authorizeReadAccess($purchaseOrder, $user, $organization);

        $pdfPath = $purchaseOrder->pdf_path;
        if ($pdfPath === null || ! Storage::disk('local')->exists($pdfPath)) {
            $pdfPath = $this->pdfService->generateAndStore($purchaseOrder, $organization);
        }

        return Storage::disk('local')->response($pdfPath, "{$purchaseOrder->po_no}.pdf", [
            'Content-Type' => 'application/pdf',
            'Cache-Control' => 'private, max-age=300',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function cancel(
        Request $request,
        PurchaseOrder $purchaseOrder,
        TenantContext $tenantContext,
    ): RedirectResponse {
        $user = $request->user();
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($user === null || $organization === null || $role === null || ! $role->canManageFinance(), 403);
        abort_if($purchaseOrder->org_id !== $organization->id, 403);

        try {
            $this->purchaseOrders->cancel($purchaseOrder, $organization, $user);
        } catch (InvalidArgumentException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return back()->with('success', __('app.po.cancelled_success'));
    }

    private function authorizeReadAccess(PurchaseOrder $purchaseOrder, User $user, Organization $organization): void
    {
        abort_if($purchaseOrder->org_id !== $organization->id, 403);

        $accessibleIds = $user->accessibleDepartmentIds($organization);
        if ($accessibleIds === null) {
            return;
        }

        abort_unless(in_array($purchaseOrder->dept_id, $accessibleIds, true), 403);
    }
}
