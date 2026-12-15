<?php

namespace App\Http\Controllers;

use App\Domain\Procurement\Services\InvoiceManagementService;
use App\Domain\Procurement\Services\InvoiceMatchService;
use App\Enums\InvoiceMatchStatus;
use App\Enums\PaymentStatus;
use App\Enums\PurchaseOrderStatus;
use App\Http\Requests\OverrideInvoiceRequest;
use App\Http\Requests\StoreManualInvoiceRequest;
use App\Http\Requests\UpdateInvoicePaymentRequest;
use App\Models\PurchaseOrder;
use App\Models\VendorInvoice;
use App\Support\TenantContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class VendorInvoiceController extends Controller
{
    public function __construct(
        private readonly InvoiceManagementService $invoices,
        private readonly InvoiceMatchService $matcher,
    ) {}

    public function index(Request $request, TenantContext $tenantContext): Response
    {
        $user = $request->user();
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($user === null || $organization === null || $role === null, 403);

        $accessibleIds = $user->accessibleDepartmentIds($organization);
        $matchFilter = $request->string('match_stat')->trim()->value();
        $payFilter = $request->string('pay_stat')->trim()->value();
        $search = $request->string('q')->trim()->value();

        $query = VendorInvoice::query()
            ->with([
                'vendor:id,name',
                'purchaseOrder:id,ulid,po_no,buy_type,dept_id',
            ]);

        if ($accessibleIds !== null) {
            $query->whereHas('purchaseOrder', static fn ($q) => $q->whereIn('dept_id', $accessibleIds));
        }

        if ($matchFilter !== '' && $matchFilter !== 'all') {
            $query->where('match_stat', $matchFilter);
        }

        if ($payFilter !== '' && $payFilter !== 'all') {
            $query->where('pay_stat', $payFilter);
        }

        if ($search !== '') {
            $query->where(static function ($q) use ($search): void {
                $q->where('inv_no', 'like', "%{$search}%")
                    ->orWhereHas('vendor', static fn ($vq) => $vq->where('name', 'like', "%{$search}%"));
            });
        }

        $invoiceRows = array_values(
            $query->latest()->limit(100)->get()->map(static fn (VendorInvoice $inv): array => [
                'ulid' => $inv->ulid,
                'inv_no' => $inv->inv_no,
                'inv_dt' => $inv->inv_dt->toDateString(),
                'due_dt' => $inv->due_dt?->toDateString(),
                'vendor' => $inv->vendor !== null ? $inv->vendor->name : '-',
                'po_ulid' => $inv->purchaseOrder !== null ? $inv->purchaseOrder->ulid : '',
                'po_no' => $inv->purchaseOrder !== null ? $inv->purchaseOrder->po_no : '-',
                'buy_type' => $inv->purchaseOrder !== null ? $inv->purchaseOrder->buy_type->value : 'goods',
                'currency' => $inv->currency,
                'total_amt' => (float) $inv->total_amt,
                'match_stat' => $inv->match_stat->value,
                'pay_stat' => $inv->pay_stat->value,
                'src_type' => $inv->src_type,
                'issues_count' => is_array($inv->match_json['issues'] ?? null)
                    ? count($inv->match_json['issues'])
                    : 0,
            ])->all()
        );

        $activePosForManual = [];
        if ($role->canManageFinance()) {
            $activePosForManual = array_values(
                PurchaseOrder::query()
                    ->with(['vendor:id,name', 'items'])
                    ->whereNotIn('status', [PurchaseOrderStatus::Cancelled, PurchaseOrderStatus::Closed])
                    ->latest()
                    ->limit(50)
                    ->get()
                    ->map(static fn (PurchaseOrder $po): array => [
                        'ulid' => $po->ulid,
                        'po_no' => $po->po_no,
                        'vendor' => $po->vendor !== null ? $po->vendor->name : '-',
                        'currency' => $po->currency,
                        'items' => array_values(
                            $po->items->map(static fn ($item): array => [
                                'id' => $item->id,
                                'item_name' => $item->item_name,
                                'unit' => $item->unit,
                                'qty_ord' => (float) $item->qty_ord,
                                'unit_price' => (float) $item->unit_price,
                            ])->all()
                        ),
                    ])->all()
            );
        }

        return Inertia::render('invoices/index', [
            'invoices' => $invoiceRows,
            'activePos' => $activePosForManual,
            'canManageFinance' => $role->canManageFinance(),
            'filters' => [
                'match_stat' => $matchFilter !== '' ? $matchFilter : 'all',
                'pay_stat' => $payFilter !== '' ? $payFilter : 'all',
                'q' => $search,
            ],
        ]);
    }

    public function show(Request $request, VendorInvoice $vendorInvoice, TenantContext $tenantContext): Response
    {
        $user = $request->user();
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($user === null || $organization === null || $role === null, 403);
        abort_if($vendorInvoice->org_id !== $organization->id, 403);

        $vendorInvoice->load([
            'vendor:id,name,email,bank_name,bank_acct,bank_hold',
            'purchaseOrder' => static fn ($q) => $q->with(['department:id,code,name', 'items']),
            'items',
            'overrideBy:id,name',
        ]);

        $accessibleIds = $user->accessibleDepartmentIds($organization);
        if ($accessibleIds !== null && $vendorInvoice->purchaseOrder !== null) {
            abort_unless(in_array($vendorInvoice->purchaseOrder->dept_id, $accessibleIds, true), 403);
        }

        $canManageFinance = $role->canManageFinance();
        $canPay = $canManageFinance
            && in_array($vendorInvoice->match_stat, [InvoiceMatchStatus::Matched, InvoiceMatchStatus::OverrideApproved], true);

        return Inertia::render('invoices/show', [
            'invoice' => [
                'ulid' => $vendorInvoice->ulid,
                'inv_no' => $vendorInvoice->inv_no,
                'inv_dt' => $vendorInvoice->inv_dt->toDateString(),
                'due_dt' => $vendorInvoice->due_dt?->toDateString(),
                'currency' => $vendorInvoice->currency,
                'subtotal' => (float) $vendorInvoice->subtotal,
                'tax_amt' => (float) $vendorInvoice->tax_amt,
                'total_amt' => (float) $vendorInvoice->total_amt,
                'src_type' => $vendorInvoice->src_type,
                'match_stat' => $vendorInvoice->match_stat->value,
                'match_json' => $vendorInvoice->match_json,
                'ovr_note' => $vendorInvoice->ovr_note,
                'ovr_by' => $vendorInvoice->overrideBy?->name,
                'pay_stat' => $vendorInvoice->pay_stat->value,
                'paid_at' => $vendorInvoice->paid_at?->toIso8601String(),
                'file_url' => $vendorInvoice->file_path !== null
                    ? route('media.invoice-file', ['invoiceUlid' => $vendorInvoice->ulid])
                    : null,
                'pay_file_url' => $vendorInvoice->pay_file !== null
                    ? route('media.payment-proof', ['invoiceUlid' => $vendorInvoice->ulid])
                    : null,
                'vendor' => $vendorInvoice->vendor !== null ? [
                    'name' => $vendorInvoice->vendor->name,
                    'email' => $vendorInvoice->vendor->email,
                    'bank_name' => $vendorInvoice->vendor->bank_name,
                    'bank_acct' => $vendorInvoice->vendor->bank_acct,
                    'bank_hold' => $vendorInvoice->vendor->bank_hold,
                ] : null,
                'po' => $vendorInvoice->purchaseOrder !== null ? [
                    'ulid' => $vendorInvoice->purchaseOrder->ulid,
                    'po_no' => $vendorInvoice->purchaseOrder->po_no,
                    'buy_type' => $vendorInvoice->purchaseOrder->buy_type->value,
                    'status' => $vendorInvoice->purchaseOrder->status->value,
                    'svc_ok_at' => $vendorInvoice->purchaseOrder->svc_ok_at?->toIso8601String(),
                    'department' => $vendorInvoice->purchaseOrder->department !== null
                        ? "{$vendorInvoice->purchaseOrder->department->code} · {$vendorInvoice->purchaseOrder->department->name}"
                        : '-',
                ] : null,
                'items' => array_values(
                    $vendorInvoice->items->map(static fn ($item): array => [
                        'id' => $item->id,
                        'po_item_id' => $item->po_item_id,
                        'item_name' => $item->item_name,
                        'qty_bill' => (float) $item->qty_bill,
                        'unit_price' => (float) $item->unit_price,
                        'line_total' => (float) $item->line_total,
                    ])->all()
                ),
            ],
            'abilities' => [
                'can_rematch' => $canManageFinance && $vendorInvoice->match_stat !== InvoiceMatchStatus::OverrideApproved,
                'can_override' => $canManageFinance && in_array($vendorInvoice->match_stat, [InvoiceMatchStatus::VarianceDetected, InvoiceMatchStatus::Pending], true),
                'can_pay' => $canPay,
            ],
        ]);
    }

    public function storeManual(
        StoreManualInvoiceRequest $request,
        PurchaseOrder $purchaseOrder,
        TenantContext $tenantContext,
    ): RedirectResponse {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);
        abort_if($purchaseOrder->org_id !== $organization->id, 403);

        $attachment = $request->file('attachment');

        try {
            $invoice = $this->invoices->createManualInvoice(
                purchaseOrder: $purchaseOrder,
                organization: $organization,
                actor: $user,
                payload: $request->toServicePayload(),
                attachment: $attachment instanceof UploadedFile ? $attachment : null,
            );
        } catch (InvalidArgumentException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return to_route('invoices.show', $invoice)
            ->with('success', __('app.invoices.recorded_manual'));
    }

    public function rematch(
        Request $request,
        VendorInvoice $vendorInvoice,
        TenantContext $tenantContext,
    ): RedirectResponse {
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($organization === null || $role === null || ! $role->canManageFinance(), 403);
        abort_if($vendorInvoice->org_id !== $organization->id, 403);

        $this->matcher->evaluate($vendorInvoice);

        return back()->with('success', __('app.invoices.rematched'));
    }

    public function override(
        OverrideInvoiceRequest $request,
        VendorInvoice $vendorInvoice,
        TenantContext $tenantContext,
    ): RedirectResponse {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);
        abort_if($vendorInvoice->org_id !== $organization->id, 403);

        try {
            $this->invoices->overrideVariance(
                invoice: $vendorInvoice,
                organization: $organization,
                actor: $user,
                reason: $request->string('note')->trim()->value(),
            );
        } catch (InvalidArgumentException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return back()->with('success', __('app.invoices.overridden'));
    }

    public function updatePayment(
        UpdateInvoicePaymentRequest $request,
        VendorInvoice $vendorInvoice,
        TenantContext $tenantContext,
    ): RedirectResponse {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);
        abort_if($vendorInvoice->org_id !== $organization->id, 403);

        $proof = $request->file('proof_file');
        $status = PaymentStatus::from($request->string('pay_stat')->value());

        try {
            $this->invoices->updatePaymentStatus(
                invoice: $vendorInvoice,
                organization: $organization,
                actor: $user,
                nextStatus: $status,
                proofFile: $proof instanceof UploadedFile ? $proof : null,
            );
        } catch (InvalidArgumentException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return back()->with(
            'success',
            $status === PaymentStatus::Paid ? __('app.invoices.marked_paid') : __('app.invoices.marked_scheduled'),
        );
    }
}
