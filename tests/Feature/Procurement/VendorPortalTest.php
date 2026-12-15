<?php

use App\Domain\Procurement\Services\PurchaseOrderService;
use App\Domain\Procurement\Services\PurchaseRequestService;
use App\Enums\InvoiceMatchStatus;
use App\Enums\OrganizationRole;
use App\Enums\PurchaseOrderStatus;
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

test('vendor can access login-free portal, download PDF, confirm ETA, upload photo & PDF invoices, and tenant isolation protects files', function () {
    Storage::fake('local');
    Mail::fake();

    $owner = User::factory()->create();
    $otherOwner = User::factory()->create();

    $orgA = Organization::create(['name' => 'PT Tenant A', 'slug' => 'pt-tenant-a', 'tax_pct' => 11.00]);
    $orgB = Organization::create(['name' => 'PT Tenant B', 'slug' => 'pt-tenant-b', 'tax_pct' => 11.00]);

    $deptA = Department::withoutTenantScope()->create(['org_id' => $orgA->id, 'code' => 'OPS', 'name' => 'Ops', 'mgr_id' => $owner->id, 'is_active' => true]);

    OrganizationMember::create(['org_id' => $orgA->id, 'user_id' => $owner->id, 'dept_id' => $deptA->id, 'role' => OrganizationRole::Owner, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $orgB->id, 'user_id' => $otherOwner->id, 'role' => OrganizationRole::Owner, 'is_active' => true]);

    $owner->forceFill(['curr_org_id' => $orgA->id])->save();
    $otherOwner->forceFill(['curr_org_id' => $orgB->id])->save();

    $vendor = Vendor::withoutTenantScope()->create([
        'org_id' => $orgA->id,
        'code' => 'VND-300',
        'name' => 'CV Mitra Logistik',
        'email' => 'billing@mitralogistik.example',
        'pay_days' => 14,
        'is_active' => true,
    ]);

    /** @var PurchaseRequestService $prService */
    $prService = app(PurchaseRequestService::class);
    /** @var PurchaseOrderService $poService */
    $poService = app(PurchaseOrderService::class);

    // Solo owner auto-approves + auto-issues PO because vendor is present
    $pr = $prService->create($orgA, $owner, [
        'department_id' => $deptA->id,
        'vendor_id' => $vendor->id,
        'buy_type' => 'goods',
        'title' => 'Pengadaan Bahan Kemasan',
        'items' => [
            ['item_name' => 'Box Karton', 'unit' => 'pcs', 'qty' => 50, 'unit_price' => 10000],
        ],
    ], submitNow: true);

    /** @var PurchaseOrder $po */
    $po = PurchaseOrder::forOrganization($orgA->id)->where('pr_id', $pr->id)->firstOrFail();
    $poItem = $po->items()->firstOrFail();

    $sent = $poService->sendToVendor($po, $orgA, $owner, ['ship_addr' => 'Gudang Barat']);
    $token = basename((string) parse_url($sent['vendorUrl'], PHP_URL_PATH));

    // Guest vendor opens portal and downloads PDF without logging in
    $this->get("/v/po/{$token}")->assertOk();
    $this->get("/v/po/{$token}/pdf")
        ->assertOk()
        ->assertHeader('Content-Type', 'application/pdf')
        ->assertHeader('X-Content-Type-Options', 'nosniff');

    // Vendor confirms order + ETA
    $etaDate = now()->addDays(3)->toDateString();
    $this->post("/v/po/{$token}/confirm", [
        'eta_date' => $etaDate,
        'note' => 'Kirim via ekspedisi internal pagi hari.',
    ])->assertRedirect("/v/po/{$token}");

    $po->refresh();
    expect($po->status)->toBe(PurchaseOrderStatus::VendorConfirmed);
    expect($po->v_eta_dt?->toDateString())->toBe($etaDate);

    // Vendor SVG upload must be rejected
    $this->post("/v/po/{$token}/invoices", [
        'inv_no' => 'INV-BAD-SVG',
        'inv_dt' => now()->toDateString(),
        'attachment' => UploadedFile::fake()->createWithContent('bad.svg', '<svg><script>alert(1)</script></svg>'),
        'items' => [
            ['po_item_id' => $poItem->id, 'qty_bill' => 50, 'unit_price' => 10000],
        ],
    ])->assertSessionHasErrors('attachment');

    // Vendor uploads photo invoice -> stored as compressed WebP + 400px thumb in private disk
    $this->post("/v/po/{$token}/invoices", [
        'inv_no' => 'INV-ML-001',
        'inv_dt' => now()->toDateString(),
        'attachment' => UploadedFile::fake()->image('invoice-photo.jpg', 2000, 1500),
        'items' => [
            ['po_item_id' => $poItem->id, 'qty_bill' => 50, 'unit_price' => 10000],
        ],
    ])->assertRedirect("/v/po/{$token}");

    $photoInv = VendorInvoice::forOrganization($orgA->id)->where('inv_no', 'INV-ML-001')->first();
    expect($photoInv)->not->toBeNull();
    expect($photoInv?->match_stat)->toBe(InvoiceMatchStatus::VarianceDetected);
    expect($photoInv?->match_json['issues'] ?? [])->toContain('qty_overbilled');
    expect((string) $photoInv?->file_path)->toEndWith('.webp');
    Storage::disk('local')->assertExists((string) $photoInv?->file_path);
    Storage::disk('local')->assertExists(str_replace('.webp', '_thumb.webp', (string) $photoInv?->file_path));

    // Vendor also uploads real PDF invoice
    $this->post("/v/po/{$token}/invoices", [
        'inv_no' => 'INV-ML-002',
        'inv_dt' => now()->toDateString(),
        'attachment' => UploadedFile::fake()->createWithContent('invoice.pdf', "%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF"),
        'items' => [
            ['po_item_id' => $poItem->id, 'qty_bill' => 10, 'unit_price' => 10000],
        ],
    ])->assertRedirect("/v/po/{$token}");

    $pdfInv = VendorInvoice::forOrganization($orgA->id)->where('inv_no', 'INV-ML-002')->first();
    expect($pdfInv)->not->toBeNull();
    expect((string) $pdfInv?->file_path)->toEndWith('.pdf');
    Storage::disk('local')->assertExists((string) $pdfInv?->file_path);

    // Tenant A owner can access invoice attachment; Tenant B owner gets 404 (tenant isolation)
    $this->actingAs($owner)
        ->get(route('media.invoice-file', ['invoiceUlid' => $photoInv?->ulid]))
        ->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff');

    $this->actingAs($otherOwner)
        ->get(route('media.invoice-file', ['invoiceUlid' => $photoInv?->ulid]))
        ->assertNotFound();
});
