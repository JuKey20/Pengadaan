<?php

namespace App\Http\Controllers;

use App\Domain\Procurement\Services\MagicLinkService;
use App\Domain\Procurement\Services\PurchaseOrderPdfService;
use App\Domain\Procurement\Services\PurchaseOrderService;
use App\Enums\PurchaseOrderStatus;
use App\Http\Requests\VendorConfirmPoRequest;
use App\Http\Requests\VendorUploadInvoiceRequest;
use App\Models\Organization;
use App\Models\PurchaseOrder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class VendorPortalController extends Controller
{
    public function __construct(
        private readonly MagicLinkService $magicLinks,
        private readonly PurchaseOrderService $purchaseOrders,
        private readonly PurchaseOrderPdfService $pdfService,
    ) {}

    public function show(string $token): Response
    {
        $resolved = $this->resolveActiveContext($token);

        if ($resolved['state'] !== 'valid' || $resolved['po'] === null || $resolved['org'] === null) {
            return Inertia::render('public/vendor-po', [
                'state' => $resolved['state'],
                'token' => $token,
                'po' => null,
            ]);
        }

        /** @var PurchaseOrder $po */
        $po = $resolved['po'];
        /** @var Organization $org */
        $org = $resolved['org'];

        $po->load([
            'vendor:id,name,pic_name,email,wa_phone',
            'department:id,code,name',
            'items',
            'vendorInvoices' => static fn ($q) => $q->withoutTenantScope()->latest(),
        ]);

        return Inertia::render('public/vendor-po', [
            'state' => 'valid',
            'token' => $token,
            'po' => [
                'organization_name' => $org->name,
                'tax_lbl' => $org->tax_lbl,
                'po_no' => $po->po_no,
                'buy_type' => $po->buy_type->value,
                'currency' => $po->currency,
                'subtotal' => (float) $po->subtotal,
                'tax_pct' => (float) $po->tax_pct,
                'tax_amt' => (float) $po->tax_amt,
                'total_amt' => (float) $po->total_amt,
                'pay_days' => $po->pay_days,
                'ship_addr' => $po->ship_addr,
                'notes' => $po->notes,
                'status' => $po->status->value,
                'v_conf_at' => $po->v_conf_at?->toIso8601String(),
                'v_eta_dt' => $po->v_eta_dt?->toDateString(),
                'v_note' => $po->v_note,
                'vendor_name' => $po->vendor !== null ? $po->vendor->name : 'Vendor',
                'department' => $po->department !== null ? $po->department->name : '-',
                'pdf_url' => route('vendor-portal.pdf', ['token' => $token]),
                'items' => array_values(
                    $po->items->map(static fn ($item): array => [
                        'id' => $item->id,
                        'item_name' => $item->item_name,
                        'unit' => $item->unit,
                        'qty_ord' => (float) $item->qty_ord,
                        'unit_price' => (float) $item->unit_price,
                        'line_total' => (float) $item->line_total,
                    ])->all()
                ),
                'invoices' => array_values(
                    $po->vendorInvoices->map(static fn ($inv): array => [
                        'inv_no' => $inv->inv_no,
                        'inv_dt' => $inv->inv_dt->toDateString(),
                        'currency' => $inv->currency,
                        'total_amt' => (float) $inv->total_amt,
                        'match_stat' => $inv->match_stat->value,
                    ])->all()
                ),
            ],
        ]);
    }

    public function downloadPdf(string $token): StreamedResponse
    {
        $resolved = $this->resolveActiveContext($token);
        abort_if($resolved['state'] !== 'valid' || $resolved['po'] === null || $resolved['org'] === null, 404);

        $po = $resolved['po'];
        $org = $resolved['org'];

        $pdfPath = $po->pdf_path;
        if ($pdfPath === null || ! Storage::disk('local')->exists($pdfPath)) {
            $pdfPath = $this->pdfService->generateAndStore($po, $org, route('vendor-portal.show', ['token' => $token]));
        }

        return Storage::disk('local')->response($pdfPath, "{$po->po_no}.pdf", [
            'Content-Type' => 'application/pdf',
            'Cache-Control' => 'private, max-age=300',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function confirm(VendorConfirmPoRequest $request, string $token): RedirectResponse
    {
        $resolved = $this->resolveActiveContext($token);
        if ($resolved['state'] !== 'valid' || $resolved['po'] === null) {
            return to_route('vendor-portal.show', ['token' => $token]);
        }

        try {
            $this->purchaseOrders->confirmByVendor(
                purchaseOrder: $resolved['po'],
                etaDate: $request->string('eta_date')->value(),
                note: $request->string('note')->trim()->value() ?: null,
                ipAddress: $request->ip(),
            );
        } catch (InvalidArgumentException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return to_route('vendor-portal.show', ['token' => $token])
            ->with('success', __('app.vendor_portal.confirmed_success'));
    }

    public function uploadInvoice(VendorUploadInvoiceRequest $request, string $token): RedirectResponse
    {
        $resolved = $this->resolveActiveContext($token);
        if ($resolved['state'] !== 'valid' || $resolved['po'] === null) {
            return to_route('vendor-portal.show', ['token' => $token]);
        }

        $attachment = $request->file('attachment');
        abort_unless($attachment instanceof UploadedFile, 422);

        try {
            $this->purchaseOrders->submitVendorInvoice(
                purchaseOrder: $resolved['po'],
                payload: $request->toServicePayload(),
                attachment: $attachment,
                ipAddress: $request->ip(),
            );
        } catch (InvalidArgumentException $exception) {
            return back()->withErrors(['attachment' => $exception->getMessage()])->withInput();
        }

        return to_route('vendor-portal.show', ['token' => $token])
            ->with('success', __('app.vendor_portal.invoice_uploaded'));
    }

    /**
     * @return array{state: 'valid'|'expired'|'closed'|'invalid', po: PurchaseOrder|null, org: Organization|null}
     */
    private function resolveActiveContext(string $token): array
    {
        $magicToken = $this->magicLinks->resolveVendorPoToken($token);
        if ($magicToken === null || $magicToken->isUsed()) {
            return ['state' => 'invalid', 'po' => null, 'org' => null];
        }

        if ($magicToken->isExpired()) {
            return ['state' => 'expired', 'po' => null, 'org' => null];
        }

        $po = PurchaseOrder::withoutTenantScope()->find($magicToken->tgt_id);
        $org = Organization::query()->find($magicToken->org_id);

        if ($po === null || $org === null) {
            return ['state' => 'invalid', 'po' => null, 'org' => null];
        }

        if (in_array($po->status, [PurchaseOrderStatus::Cancelled, PurchaseOrderStatus::Closed], true)) {
            return ['state' => 'closed', 'po' => $po, 'org' => $org];
        }

        return ['state' => 'valid', 'po' => $po, 'org' => $org];
    }
}
