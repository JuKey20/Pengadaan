<?php

use App\Domain\Procurement\Services\PurchaseRequestService;
use App\Enums\MediaPreset;
use App\Enums\OrganizationRole;
use App\Enums\PurchaseOrderStatus;
use App\Enums\PurchaseRequestStatus;
use App\Mail\PurchaseOrderVendorMail;
use App\Models\ApprovalRule;
use App\Models\ApprovalRuleStep;
use App\Models\Department;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\PurchaseOrder;
use App\Models\User;
use App\Models\Vendor;
use App\Support\Media\ImageOptimizationService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;

test('approved PR with vendor auto-issues PO with branded PDF, and finance can send to vendor or cancel', function () {
    Storage::fake('local');
    Mail::fake();

    $owner = User::factory()->create();
    $finance = User::factory()->create();
    $requester = User::factory()->create();

    $org = Organization::create([
        'name' => 'PT Kopi Maju Jaya',
        'slug' => 'pt-kopi-maju-jaya',
        'tax_pct' => 11.00,
    ]);

    // Upload real PNG logo to verify DomPDF logo rendering pipeline
    $logo = app(ImageOptimizationService::class)->store(
        UploadedFile::fake()->image('brand.png', 400, 200),
        $org->id,
        MediaPreset::Logo,
    );
    $org->update(['logo_path' => $logo->path]);

    $dept = Department::withoutTenantScope()->create([
        'org_id' => $org->id,
        'code' => 'OPS',
        'name' => 'Operasional',
        'mgr_id' => $owner->id,
        'is_active' => true,
    ]);

    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $owner->id, 'dept_id' => $dept->id, 'role' => OrganizationRole::Owner, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $finance->id, 'dept_id' => $dept->id, 'role' => OrganizationRole::Finance, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $requester->id, 'dept_id' => $dept->id, 'role' => OrganizationRole::Requester, 'is_active' => true]);

    $owner->forceFill(['curr_org_id' => $org->id])->save();
    $finance->forceFill(['curr_org_id' => $org->id])->save();
    $requester->forceFill(['curr_org_id' => $org->id])->save();

    $vendor = Vendor::withoutTenantScope()->create([
        'org_id' => $org->id,
        'code' => 'VND-100',
        'name' => 'PT Supplier Nusantara',
        'email' => 'sales@suppliernusantara.example',
        'wa_phone' => '628123456789',
        'pay_days' => 14,
        'is_active' => true,
    ]);

    $rule = ApprovalRule::withoutTenantScope()->create([
        'org_id' => $org->id,
        'name' => 'Single Owner Approval',
        'min_amt' => 0,
        'priority' => 10,
        'is_active' => true,
    ]);
    ApprovalRuleStep::create(['rule_id' => $rule->id, 'step_no' => 1, 'aprv_type' => 'role_owner']);

    /** @var PurchaseRequestService $prService */
    $prService = app(PurchaseRequestService::class);
    $pr = $prService->create($org, $requester, [
        'department_id' => $dept->id,
        'vendor_id' => $vendor->id,
        'buy_type' => 'goods',
        'title' => 'Order Cup & Lid Cabang Pusat',
        'items' => [
            ['item_name' => 'Paper Cup 16oz', 'unit' => 'dus', 'qty' => 10, 'unit_price' => 300000],
        ],
    ], submitNow: true);

    $step = $pr->approvalSteps()->firstOrFail();

    // Owner approves final step -> auto-converts PR to Issued PO + generates PDF
    $this->actingAs($owner)
        ->post("/approvals/{$step->id}/decide", ['decision' => 'approve'])
        ->assertRedirect();

    $pr->refresh();
    expect($pr->status)->toBe(PurchaseRequestStatus::ConvertedToPo);

    $po = PurchaseOrder::forOrganization($org->id)->where('pr_id', $pr->id)->first();
    expect($po)->not->toBeNull();
    expect($po?->status)->toBe(PurchaseOrderStatus::Issued);
    expect($po?->pdf_path)->not->toBeNull();
    Storage::disk('local')->assertExists((string) $po?->pdf_path);

    $pdfContent = Storage::disk('local')->get((string) $po?->pdf_path);
    expect(str_starts_with((string) $pdfContent, '%PDF-'))->toBeTrue();

    // Requester cannot send PO to vendor
    $this->actingAs($requester)
        ->post("/purchase-orders/{$po?->ulid}/send", ['pay_days' => 14])
        ->assertForbidden();

    // Finance downloads PDF and sends PO to vendor
    $this->actingAs($finance)
        ->get("/purchase-orders/{$po?->ulid}/pdf")
        ->assertOk()
        ->assertHeader('Content-Type', 'application/pdf')
        ->assertHeader('X-Content-Type-Options', 'nosniff');

    $this->actingAs($finance)
        ->post("/purchase-orders/{$po?->ulid}/send", [
            'pay_days' => 21,
            'ship_addr' => 'Gudang Jl. Sudirman No. 1',
        ])
        ->assertRedirect();

    $po?->refresh();
    expect($po?->status)->toBe(PurchaseOrderStatus::Sent);
    expect($po?->pay_days)->toBe(21);
    Mail::assertSent(PurchaseOrderVendorMail::class, fn (PurchaseOrderVendorMail $mail): bool => $mail->hasTo($vendor->email));

    // Finance can cancel PO while no GRN/invoice exists
    $this->actingAs($finance)
        ->post("/purchase-orders/{$po?->ulid}/cancel")
        ->assertRedirect();

    expect($po?->fresh()?->status)->toBe(PurchaseOrderStatus::Cancelled);
});

test('approved PR without vendor enters finance queue and finance assigns vendor to issue PO', function () {
    Storage::fake('local');
    Mail::fake();

    $owner = User::factory()->create();
    $finance = User::factory()->create();
    $requester = User::factory()->create();

    $org = Organization::create(['name' => 'PT Queue PO', 'slug' => 'pt-queue-po']);
    $dept = Department::withoutTenantScope()->create(['org_id' => $org->id, 'code' => 'IT', 'name' => 'IT', 'mgr_id' => $owner->id, 'is_active' => true]);

    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $owner->id, 'dept_id' => $dept->id, 'role' => OrganizationRole::Owner, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $finance->id, 'dept_id' => $dept->id, 'role' => OrganizationRole::Finance, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $requester->id, 'dept_id' => $dept->id, 'role' => OrganizationRole::Requester, 'is_active' => true]);

    $finance->forceFill(['curr_org_id' => $org->id])->save();
    $requester->forceFill(['curr_org_id' => $org->id])->save();

    $vendor = Vendor::withoutTenantScope()->create([
        'org_id' => $org->id,
        'code' => 'VND-200',
        'name' => 'PT Cloud Indonesia',
        'pay_days' => 30,
        'is_active' => true,
    ]);

    /** @var PurchaseRequestService $prService */
    $prService = app(PurchaseRequestService::class);
    $pr = $prService->create($org, $requester, [
        'department_id' => $dept->id,
        'buy_type' => 'service',
        'title' => 'Langganan Server Tahunan',
        'items' => [
            ['item_name' => 'VPS Production', 'unit' => 'tahun', 'qty' => 1, 'unit_price' => 4000000],
        ],
    ], submitNow: true);

    $step = $pr->approvalSteps()->firstOrFail();
    $prService->decide($step, $owner, 'approve', null, 'in_app');

    $pr->refresh();
    expect($pr->status)->toBe(PurchaseRequestStatus::Approved);

    // Requester is forbidden from issuing PO
    $this->actingAs($requester)
        ->post("/purchase-requests/{$pr->ulid}/issue-po", ['vendor_id' => $vendor->id])
        ->assertForbidden();

    // Finance assigns vendor and issues PO
    $this->actingAs($finance)
        ->post("/purchase-requests/{$pr->ulid}/issue-po", [
            'vendor_id' => $vendor->id,
            'pay_days' => 30,
            'ship_addr' => 'HQ Office',
        ])
        ->assertRedirect();

    $pr->refresh();
    expect($pr->status)->toBe(PurchaseRequestStatus::ConvertedToPo);
    expect(PurchaseOrder::forOrganization($org->id)->where('pr_id', $pr->id)->exists())->toBeTrue();
});
