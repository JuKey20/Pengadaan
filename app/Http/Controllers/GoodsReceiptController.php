<?php

namespace App\Http\Controllers;

use App\Domain\Procurement\Services\GoodsReceiptService;
use App\Enums\PurchaseOrderStatus;
use App\Http\Requests\ConfirmServiceCompletionRequest;
use App\Http\Requests\StoreGoodsReceiptRequest;
use App\Models\GoodsReceipt;
use App\Models\Organization;
use App\Models\PurchaseOrder;
use App\Models\User;
use App\Support\TenantContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class GoodsReceiptController extends Controller
{
    public function __construct(
        private readonly GoodsReceiptService $goodsReceipts,
    ) {}

    public function index(Request $request, TenantContext $tenantContext): Response
    {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);

        $accessibleIds = $user->accessibleDepartmentIds($organization);

        $openPoQuery = PurchaseOrder::query()
            ->with(['vendor:id,name', 'department:id,code,name', 'items'])
            ->whereIn('status', [
                PurchaseOrderStatus::Issued,
                PurchaseOrderStatus::Sent,
                PurchaseOrderStatus::VendorConfirmed,
                PurchaseOrderStatus::PartiallyReceived,
            ])
            ->latest();

        $grnQuery = GoodsReceipt::query()
            ->with([
                'purchaseOrder:id,ulid,po_no,vendor_id,dept_id',
                'purchaseOrder.vendor:id,name',
                'receivedBy:id,name',
                'items.purchaseOrderItem:id,item_name,unit',
            ])
            ->latest('rcv_at')
            ->limit(100);

        if ($accessibleIds !== null) {
            $openPoQuery->whereIn('dept_id', $accessibleIds);
            $grnQuery->whereHas('purchaseOrder', static fn ($q) => $q->whereIn('dept_id', $accessibleIds));
        }

        $receivableOrders = array_values(
            $openPoQuery->get()->map(static fn (PurchaseOrder $po): array => [
                'ulid' => $po->ulid,
                'po_no' => $po->po_no,
                'buy_type' => $po->buy_type->value,
                'status' => $po->status->value,
                'vendor' => $po->vendor !== null ? $po->vendor->name : '-',
                'department' => $po->department !== null
                    ? "{$po->department->code} · {$po->department->name}"
                    : '-',
                'v_eta_dt' => $po->v_eta_dt?->toDateString(),
                'items' => array_values(
                    $po->items->map(static fn ($item): array => [
                        'id' => $item->id,
                        'item_name' => $item->item_name,
                        'unit' => $item->unit,
                        'qty_ord' => (float) $item->qty_ord,
                        'qty_rcv' => (float) $item->qty_rcv,
                        'remaining' => max(0.0, round((float) $item->qty_ord - (float) $item->qty_rcv, 4)),
                    ])->all()
                ),
            ])->all()
        );

        $receipts = array_values(
            $grnQuery->get()->map(static fn (GoodsReceipt $grn): array => [
                'ulid' => $grn->ulid,
                'grn_no' => $grn->grn_no,
                'po_ulid' => $grn->purchaseOrder !== null ? $grn->purchaseOrder->ulid : '',
                'po_no' => $grn->purchaseOrder !== null ? $grn->purchaseOrder->po_no : '-',
                'vendor' => $grn->purchaseOrder !== null && $grn->purchaseOrder->vendor !== null
                    ? $grn->purchaseOrder->vendor->name
                    : '-',
                'receiver' => $grn->receivedBy !== null ? $grn->receivedBy->name : '-',
                'rcv_at' => $grn->rcv_at->toDateString(),
                'sj_no' => $grn->sj_no,
                'notes' => $grn->notes,
                'file_url' => $grn->file_path !== null
                    ? route('media.grn-file', ['grnUlid' => $grn->ulid])
                    : null,
                'items' => array_values(
                    $grn->items->map(static fn ($item): array => [
                        'id' => $item->id,
                        'item_name' => $item->purchaseOrderItem !== null ? $item->purchaseOrderItem->item_name : '-',
                        'unit' => $item->purchaseOrderItem !== null ? $item->purchaseOrderItem->unit : 'pcs',
                        'qty_rcv' => (float) $item->qty_rcv,
                        'cond_note' => $item->cond_note,
                    ])->all()
                ),
            ])->all()
        );

        return Inertia::render('goods-receipts/index', [
            'receivableOrders' => $receivableOrders,
            'receipts' => $receipts,
        ]);
    }

    public function store(
        StoreGoodsReceiptRequest $request,
        PurchaseOrder $purchaseOrder,
        TenantContext $tenantContext,
    ): RedirectResponse {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);

        $this->authorizeDepartmentAccess($purchaseOrder, $user, $organization);

        $attachment = $request->file('attachment');

        try {
            $this->goodsReceipts->recordReceipt(
                purchaseOrder: $purchaseOrder,
                organization: $organization,
                receiver: $user,
                payload: $request->toServicePayload(),
                attachment: $attachment instanceof UploadedFile ? $attachment : null,
            );
        } catch (InvalidArgumentException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return back()->with('success', __('app.grn.recorded_success'));
    }

    public function confirmService(
        ConfirmServiceCompletionRequest $request,
        PurchaseOrder $purchaseOrder,
        TenantContext $tenantContext,
    ): RedirectResponse {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);

        $this->authorizeDepartmentAccess($purchaseOrder, $user, $organization);

        try {
            $this->goodsReceipts->confirmServiceCompletion(
                purchaseOrder: $purchaseOrder,
                organization: $organization,
                actor: $user,
                note: $request->string('note')->trim()->value() ?: null,
            );
        } catch (InvalidArgumentException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return back()->with('success', __('app.grn.service_confirmed_success'));
    }

    private function authorizeDepartmentAccess(PurchaseOrder $purchaseOrder, User $user, Organization $organization): void
    {
        abort_if($purchaseOrder->org_id !== $organization->id, 403);

        $accessibleIds = $user->accessibleDepartmentIds($organization);
        if ($accessibleIds === null) {
            return;
        }

        abort_unless(in_array($purchaseOrder->dept_id, $accessibleIds, true), 403);
    }
}
