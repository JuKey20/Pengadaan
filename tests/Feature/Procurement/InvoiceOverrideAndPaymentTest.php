<?php

use App\Domain\Procurement\Services\PurchaseOrderService;
use App\Domain\Procurement\Services\PurchaseRequestService;
use App\Enums\InvoiceMatchStatus;
use App\Enums\OrganizationRole;
use App\Enums\PaymentStatus;
use App\Enums\PurchaseOrderStatus;
use App\Models\AuditLog;
use App\Models\Department;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\PurchaseOrder;
use App\Models\User;
use App\Models\Vendor;
use App\Models\VendorInvoice;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;

test('payment is locked on variance, finance can override with audit log, pay with proof, and auto-close PO invalidating vendor link', function () {
    Storage::fake('local');
    Mail::fake();

    $owner = User::factory()->create();
    $finance = User::factory()->create();
    $requester = User::factory()->create();
    $otherTenantOwner = User::factory()->create();

    $orgA = Organization::create([
        'name' => 'PT Finance Control A',
        'slug' => 'pt-finance-control-a',
        'tax_pct' => 0.00,
        'tol_pct' => 1.00,
    ]);
    $orgB = Organization::create([
        'name' => 'PT Finance Control B',
        'slug' => 'pt-finance-control-b',
        'tax_pct' => 0.00,
        'tol_pct' => 1.00,
    ]);

    $deptA = Department::withoutTenantScope()->create([
        'org_id' => $orgA->id,
        'code' => 'FIN',
        'name' => 'Keuangan',
        'mgr_id' => $owner->id,
        'is_active' => true,
    ]);

    OrganizationMember::create(['org_id' => $orgA->id, 'user_id' => $owner->id, 'dept_id' => $deptA->id, 'role' => OrganizationRole::Owner, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $orgA->id, 'user_id' => $finance->id, 'dept_id' => $deptA->id, 'role' => OrganizationRole::Finance, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $orgA->id, 'user_id' => $requester->id, 'dept_id' => $deptA->id, 'role' => OrganizationRole::Requester, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $orgB->id, 'user_id' => $otherTenantOwner->id, 'role' => OrganizationRole::Owner, 'is_active' => true]);

    $owner->forceFill(['curr_org_id' => $orgA->id])->save();
    $finance->forceFill(['curr_org_id' => $orgA->id])->save();
    $requester->forceFill(['curr_org_id' => $orgA->id])->save();
    $otherTenantOwner->forceFill(['curr_org_id' => $orgB->id])->save();

    $vendor = Vendor::withoutTenantScope()->create([
        'org_id' => $orgA->id,
        'code' => 'VND-PAY-1',
        'name' => 'CV Sumber Makmur',
        'email' => 'ar@sumbermakmur.example',
        'pay_days' => 14,
        'is_active' => true,
    ]);

    /** @var PurchaseRequestService $prService */
    $prService = app(PurchaseRequestService::class);
    /** @var PurchaseOrderService $poService */
    $poService = app(PurchaseOrderService::class);

    $pr = $prService->create($orgA, $owner, [
        'department_id' => $deptA->id,
        'vendor_id' => $vendor->id,
        'buy_type' => 'goods',
        'title' => 'Pengadaan Printer Kasir',
        'items' => [
            ['item_name' => 'Printer Thermal 80mm', 'unit' => 'unit', 'qty' => 2, 'unit_price' => 500_000],
        ],
    ], submitNow: true);

    /** @var PurchaseOrder $po */
    $po = PurchaseOrder::forOrganization($orgA->id)->where('pr_id', $pr->id)->firstOrFail();
    $poItem = $po->items()->firstOrFail();

    $sent = $poService->sendToVendor($po, $orgA, $finance);
    $token = basename((string) parse_url($sent['vendorUrl'], PHP_URL_PATH));

    // Record full GRN first -> PO becomes Received
    $this->actingAs($finance)
        ->post(route('purchase-orders.grns.store', $po), [
            'sj_no' => 'SJ-PRN-01',
            'rcv_at' => now()->toDateString(),
            'items' => [
                ['po_item_id' => $poItem->id, 'qty_rcv' => 2],
            ],
        ])
        ->assertSessionHas('success');

    // Requester cannot record manual finance invoice (403)
    $this->actingAs($requester)
        ->post(route('purchase-orders.invoices.manual', $po), [
            'inv_no' => 'INV-REQ-FORBIDDEN',
            'inv_dt' => now()->toDateString(),
            'items' => [
                ['po_item_id' => $poItem->id, 'qty_bill' => 2, 'unit_price' => 500_000],
            ],
        ])
        ->assertForbidden();

    // Finance records manual invoice with +10% price variance -> VarianceDetected
    $this->actingAs($finance)
        ->post(route('purchase-orders.invoices.manual', $po), [
            'inv_no' => 'INV-MAN-001',
            'inv_dt' => now()->toDateString(),
            'items' => [
                ['po_item_id' => $poItem->id, 'qty_bill' => 2, 'unit_price' => 550_000],
            ],
        ])
        ->assertRedirect();

    /** @var VendorInvoice $invoice */
    $invoice = VendorInvoice::forOrganization($orgA->id)->where('inv_no', 'INV-MAN-001')->firstOrFail();
    expect($invoice->src_type)->toBe('manual_finance');
    expect($invoice->match_stat)->toBe(InvoiceMatchStatus::VarianceDetected);

    // Payment MUST be blocked while VarianceDetected
    $this->actingAs($finance)
        ->post(route('invoices.payment', $invoice), [
            'pay_stat' => 'paid',
        ])
        ->assertSessionHas('error');

    $invoice->refresh();
    expect($invoice->pay_stat)->toBe(PaymentStatus::Unpaid);

    // Requester cannot override variance (403)
    $this->actingAs($requester)
        ->post(route('invoices.override', $invoice), [
            'note' => 'Saya coba override sendiri.',
        ])
        ->assertForbidden();

    // Finance overrides variance with mandatory reason -> OverrideApproved + AuditLog
    $this->actingAs($finance)
        ->post(route('invoices.override', $invoice), [
            'note' => 'Kenaikan harga disetujui Owner sesuai addendum resmi.',
        ])
        ->assertSessionHas('success');

    $invoice->refresh();
    expect($invoice->match_stat)->toBe(InvoiceMatchStatus::OverrideApproved);
    expect($invoice->ovr_uid)->toBe($finance->id);
    expect(
        AuditLog::forOrganization($orgA->id)
            ->where('event', 'invoice.override_approved')
            ->where('aud_id', $invoice->id)
            ->exists()
    )->toBeTrue();

    // Finance schedules payment first
    $this->actingAs($finance)
        ->post(route('invoices.payment', $invoice), [
            'pay_stat' => 'scheduled',
        ])
        ->assertSessionHas('success');

    $invoice->refresh();
    expect($invoice->pay_stat)->toBe(PaymentStatus::Scheduled);

    // Finance marks Paid with transfer proof photo -> WebP compressed + PO auto-closed + vendor magic link invalidated
    $this->actingAs($finance)
        ->post(route('invoices.payment', $invoice), [
            'pay_stat' => 'paid',
            'proof_file' => UploadedFile::fake()->image('bukti-transfer.png', 1600, 1200),
        ])
        ->assertSessionHas('success');

    $invoice->refresh();
    $po->refresh();

    expect($invoice->pay_stat)->toBe(PaymentStatus::Paid);
    expect($invoice->paid_at)->not->toBeNull();
    expect((string) $invoice->pay_file)->toEndWith('.webp');
    Storage::disk('local')->assertExists((string) $invoice->pay_file);
    expect($po->status)->toBe(PurchaseOrderStatus::Closed);

    // Tenant A finance can view payment proof; Tenant B owner gets 404
    $this->actingAs($finance)
        ->get(route('media.payment-proof', ['invoiceUlid' => $invoice->ulid]))
        ->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff');

    $this->actingAs($otherTenantOwner)
        ->get(route('media.payment-proof', ['invoiceUlid' => $invoice->ulid]))
        ->assertNotFound();

    // Vendor Magic Link is now invalidated after PO auto-closed
    $this->get("/v/po/{$token}/pdf")->assertNotFound();
    $this->post("/v/po/{$token}/confirm", [
        'eta_date' => now()->addDays(2)->toDateString(),
    ])->assertRedirect(route('vendor-portal.show', ['token' => $token]));
    $po->refresh();
    expect($po->v_eta_dt)->toBeNull();
});
