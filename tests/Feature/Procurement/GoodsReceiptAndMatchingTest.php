<?php

use App\Domain\Budget\Services\BudgetGuardService;
use App\Domain\Procurement\Services\PurchaseOrderService;
use App\Domain\Procurement\Services\PurchaseRequestService;
use App\Enums\InvoiceMatchStatus;
use App\Enums\OrganizationRole;
use App\Enums\PurchaseOrderStatus;
use App\Models\Budget;
use App\Models\Department;
use App\Models\GoodsReceipt;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\PurchaseOrder;
use App\Models\User;
use App\Models\Vendor;
use App\Models\VendorInvoice;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;

test('partial and full GRN updates PO status, blocks over-delivery, compresses surat jalan, triggers 3-way match, and moves budget to spent', function () {
    Storage::fake('local');
    Mail::fake();

    $owner = User::factory()->create();
    $otherOwner = User::factory()->create();

    $orgA = Organization::create([
        'name' => 'PT Kopi Match A',
        'slug' => 'pt-kopi-match-a',
        'tax_pct' => 0.00,
        'tol_pct' => 1.00,
    ]);
    $orgB = Organization::create([
        'name' => 'PT Kopi Match B',
        'slug' => 'pt-kopi-match-b',
        'tax_pct' => 0.00,
        'tol_pct' => 1.00,
    ]);

    $deptA = Department::withoutTenantScope()->create([
        'org_id' => $orgA->id,
        'code' => 'OPS',
        'name' => 'Operasional',
        'mgr_id' => $owner->id,
        'is_active' => true,
    ]);

    $budget = Budget::withoutTenantScope()->create([
        'org_id' => $orgA->id,
        'dept_id' => $deptA->id,
        'period_type' => 'monthly',
        'start_dt' => now()->startOfMonth()->toDateString(),
        'end_dt' => now()->endOfMonth()->toDateString(),
        'currency' => 'IDR',
        'alloc_amt' => 5_000_000,
    ]);

    OrganizationMember::create([
        'org_id' => $orgA->id,
        'user_id' => $owner->id,
        'dept_id' => $deptA->id,
        'role' => OrganizationRole::Owner,
        'is_active' => true,
    ]);
    OrganizationMember::create([
        'org_id' => $orgB->id,
        'user_id' => $otherOwner->id,
        'role' => OrganizationRole::Owner,
        'is_active' => true,
    ]);

    $owner->forceFill(['curr_org_id' => $orgA->id])->save();
    $otherOwner->forceFill(['curr_org_id' => $orgB->id])->save();

    $vendor = Vendor::withoutTenantScope()->create([
        'org_id' => $orgA->id,
        'code' => 'VND-GRN-1',
        'name' => 'PT Supplier Biji Kopi',
        'email' => 'ar@supplierkopi.example',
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
        'title' => 'Restok Biji Kopi Arabika',
        'items' => [
            ['item_name' => 'Biji Kopi Arabika', 'unit' => 'kg', 'qty' => 10, 'unit_price' => 100_000],
        ],
    ], submitNow: true);

    /** @var PurchaseOrder $po */
    $po = PurchaseOrder::forOrganization($orgA->id)->where('pr_id', $pr->id)->firstOrFail();
    $poItem = $po->items()->firstOrFail();

    // Vendor uploads invoice BEFORE GRN -> VarianceDetected (qty_overbilled)
    $sent = $poService->sendToVendor($po, $orgA, $owner);
    $token = basename((string) parse_url($sent['vendorUrl'], PHP_URL_PATH));

    $this->post("/v/po/{$token}/invoices", [
        'inv_no' => 'INV-KOPI-001',
        'inv_dt' => now()->toDateString(),
        'attachment' => UploadedFile::fake()->createWithContent('inv.pdf', "%PDF-1.4\n%%EOF"),
        'items' => [
            ['po_item_id' => $poItem->id, 'qty_bill' => 10, 'unit_price' => 100_500], // +0.5% within 1% tolerance
        ],
    ])->assertRedirect("/v/po/{$token}");

    /** @var VendorInvoice $invoice */
    $invoice = VendorInvoice::forOrganization($orgA->id)->where('inv_no', 'INV-KOPI-001')->firstOrFail();
    expect($invoice->match_stat)->toBe(InvoiceMatchStatus::VarianceDetected);
    expect($invoice->match_json['issues'] ?? [])->toContain('qty_overbilled');
    expect($invoice->match_json['issues'] ?? [])->not->toContain('price_mismatch');

    // Partial GRN (6 of 10 kg) with photo Surat Jalan -> compressed to WebP + thumb in private disk
    $this->actingAs($owner)
        ->post(route('purchase-orders.grns.store', $po), [
            'sj_no' => 'SJ-001',
            'rcv_at' => now()->toDateString(),
            'attachment' => UploadedFile::fake()->image('surat-jalan.jpg', 1800, 1200),
            'items' => [
                ['po_item_id' => $poItem->id, 'qty_rcv' => 6, 'cond_note' => 'Baik'],
            ],
        ])
        ->assertSessionHas('success');

    $po->refresh();
    $invoice->refresh();
    expect($po->status)->toBe(PurchaseOrderStatus::PartiallyReceived);
    expect($invoice->match_stat)->toBe(InvoiceMatchStatus::VarianceDetected);

    /** @var GoodsReceipt $firstGrn */
    $firstGrn = GoodsReceipt::forOrganization($orgA->id)->where('sj_no', 'SJ-001')->firstOrFail();
    expect((string) $firstGrn->file_path)->toEndWith('.webp');
    Storage::disk('local')->assertExists((string) $firstGrn->file_path);
    Storage::disk('local')->assertExists(str_replace('.webp', '_thumb.webp', (string) $firstGrn->file_path));

    // Tenant A can access GRN photo; Tenant B gets 404
    $this->actingAs($owner)
        ->get(route('media.grn-file', ['grnUlid' => $firstGrn->ulid]))
        ->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff');

    $this->actingAs($otherOwner)
        ->get(route('media.grn-file', ['grnUlid' => $firstGrn->ulid]))
        ->assertNotFound();

    // Over-delivery (5 kg when only 4 remaining) must be blocked
    $this->actingAs($owner)
        ->post(route('purchase-orders.grns.store', $po), [
            'sj_no' => 'SJ-OVER',
            'rcv_at' => now()->toDateString(),
            'items' => [
                ['po_item_id' => $poItem->id, 'qty_rcv' => 5],
            ],
        ])
        ->assertSessionHas('error');

    // Final partial GRN (4 remaining kg) -> PO becomes Received and invoice auto-matches!
    $this->actingAs($owner)
        ->post(route('purchase-orders.grns.store', $po), [
            'sj_no' => 'SJ-002',
            'rcv_at' => now()->toDateString(),
            'items' => [
                ['po_item_id' => $poItem->id, 'qty_rcv' => 4],
            ],
        ])
        ->assertSessionHas('success');

    $po->refresh();
    $invoice->refresh();
    expect($po->status)->toBe(PurchaseOrderStatus::Received);
    expect($invoice->match_stat)->toBe(InvoiceMatchStatus::Matched);

    // BudgetGuardService now counts the matched invoice as Spent
    /** @var BudgetGuardService $budgetGuard */
    $budgetGuard = app(BudgetGuardService::class);
    $summary = $budgetGuard->summarizeBudget($budget);
    expect($summary['spent'])->toBe(1_005_000.0);
});

test('price variance above organization tolerance flags price_mismatch and service PO uses 2-way match', function () {
    Storage::fake('local');
    Mail::fake();

    $owner = User::factory()->create();
    $org = Organization::create([
        'name' => 'PT Jasa Match',
        'slug' => 'pt-jasa-match',
        'tax_pct' => 0.00,
        'tol_pct' => 1.00,
    ]);
    $dept = Department::withoutTenantScope()->create([
        'org_id' => $org->id,
        'code' => 'IT',
        'name' => 'Teknologi',
        'mgr_id' => $owner->id,
        'is_active' => true,
    ]);
    OrganizationMember::create([
        'org_id' => $org->id,
        'user_id' => $owner->id,
        'dept_id' => $dept->id,
        'role' => OrganizationRole::Owner,
        'is_active' => true,
    ]);
    $owner->forceFill(['curr_org_id' => $org->id])->save();

    $vendor = Vendor::withoutTenantScope()->create([
        'org_id' => $org->id,
        'code' => 'VND-SVC-1',
        'name' => 'PT Cloud Maintenance',
        'email' => 'billing@cloudmaint.example',
        'pay_days' => 14,
        'is_active' => true,
    ]);

    /** @var PurchaseRequestService $prService */
    $prService = app(PurchaseRequestService::class);

    $pr = $prService->create($org, $owner, [
        'department_id' => $dept->id,
        'vendor_id' => $vendor->id,
        'buy_type' => 'service',
        'title' => 'Maintenance Server Tahunan',
        'items' => [
            ['item_name' => 'Jasa Maintenance Server', 'unit' => 'paket', 'qty' => 1, 'unit_price' => 2_000_000],
        ],
    ], submitNow: true);

    /** @var PurchaseOrder $po */
    $po = PurchaseOrder::forOrganization($org->id)->where('pr_id', $pr->id)->firstOrFail();
    $poItem = $po->items()->firstOrFail();

    // Finance records manual invoice BEFORE service confirmation and with +3% price variance
    $this->actingAs($owner)
        ->post(route('purchase-orders.invoices.manual', $po), [
            'inv_no' => 'INV-SVC-001',
            'inv_dt' => now()->toDateString(),
            'items' => [
                ['po_item_id' => $poItem->id, 'qty_bill' => 1, 'unit_price' => 2_060_000], // +3% > 1% tolerance
            ],
        ])
        ->assertRedirect();

    /** @var VendorInvoice $badInvoice */
    $badInvoice = VendorInvoice::forOrganization($org->id)->where('inv_no', 'INV-SVC-001')->firstOrFail();
    expect($badInvoice->match_stat)->toBe(InvoiceMatchStatus::VarianceDetected);
    expect($badInvoice->match_json['issues'] ?? [])->toContain('service_not_confirmed');
    expect($badInvoice->match_json['issues'] ?? [])->toContain('price_mismatch');

    // Second invoice at exact PO price BEFORE service confirmation -> only service_not_confirmed
    $this->actingAs($owner)
        ->post(route('purchase-orders.invoices.manual', $po), [
            'inv_no' => 'INV-SVC-002',
            'inv_dt' => now()->toDateString(),
            'items' => [
                ['po_item_id' => $poItem->id, 'qty_bill' => 1, 'unit_price' => 2_000_000],
            ],
        ])
        ->assertRedirect();

    /** @var VendorInvoice $exactInvoice */
    $exactInvoice = VendorInvoice::forOrganization($org->id)->where('inv_no', 'INV-SVC-002')->firstOrFail();
    expect($exactInvoice->match_stat)->toBe(InvoiceMatchStatus::VarianceDetected);
    expect($exactInvoice->match_json['issues'] ?? [])->toBe(['service_not_confirmed']);

    // Confirm service completion -> PO becomes Received & exactInvoice auto-matches (2-Way Match)
    $this->actingAs($owner)
        ->post(route('purchase-orders.confirm-service', $po), [
            'note' => 'Maintenance selesai dengan baik dan diverifikasi tim IT.',
        ])
        ->assertSessionHas('success');

    $po->refresh();
    $exactInvoice->refresh();
    $badInvoice->refresh();

    expect($po->status)->toBe(PurchaseOrderStatus::Received);
    expect($po->svc_ok_at)->not->toBeNull();
    expect($exactInvoice->match_stat)->toBe(InvoiceMatchStatus::Matched);
    expect($badInvoice->match_stat)->toBe(InvoiceMatchStatus::VarianceDetected);
    expect($badInvoice->match_json['issues'] ?? [])->toBe(['price_mismatch']);
});
