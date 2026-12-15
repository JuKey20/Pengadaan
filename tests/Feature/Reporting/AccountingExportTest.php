<?php

use App\Domain\Procurement\Services\GoodsReceiptService;
use App\Domain\Procurement\Services\InvoiceManagementService;
use App\Domain\Procurement\Services\PurchaseRequestService;
use App\Enums\OrganizationRole;
use App\Models\AuditLog;
use App\Models\Department;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\PurchaseOrder;
use App\Models\User;
use App\Models\Vendor;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;

test('accounting export enforces finance RBAC, supports 4 software presets in CSV/XLS, neutralizes formula injection, and logs audit', function () {
    Storage::fake('local');
    Mail::fake();

    $owner = User::factory()->create();
    $finance = User::factory()->create();
    $approver = User::factory()->create();
    $requester = User::factory()->create();
    $otherTenant = User::factory()->create();

    $orgA = Organization::create(['name' => 'PT Tutup Buku A', 'slug' => 'pt-tutup-buku-a', 'tax_pct' => 11.00, 'tax_lbl' => 'PPN']);
    $orgB = Organization::create(['name' => 'PT Tutup Buku B', 'slug' => 'pt-tutup-buku-b', 'tax_pct' => 11.00, 'tax_lbl' => 'PPN']);

    $deptA = Department::withoutTenantScope()->create([
        'org_id' => $orgA->id,
        'code' => 'OPS',
        'name' => 'Operasional',
        'mgr_id' => $owner->id,
        'is_active' => true,
    ]);

    OrganizationMember::create(['org_id' => $orgA->id, 'user_id' => $owner->id, 'dept_id' => $deptA->id, 'role' => OrganizationRole::Owner, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $orgA->id, 'user_id' => $finance->id, 'dept_id' => $deptA->id, 'role' => OrganizationRole::Finance, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $orgA->id, 'user_id' => $approver->id, 'dept_id' => $deptA->id, 'role' => OrganizationRole::Approver, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $orgA->id, 'user_id' => $requester->id, 'dept_id' => $deptA->id, 'role' => OrganizationRole::Requester, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $orgB->id, 'user_id' => $otherTenant->id, 'role' => OrganizationRole::Owner, 'is_active' => true]);

    foreach ([$owner, $finance, $approver, $requester] as $u) {
        $u->forceFill(['curr_org_id' => $orgA->id])->save();
    }
    $otherTenant->forceFill(['curr_org_id' => $orgB->id])->save();

    // Vendor name intentionally contains spreadsheet formula payload to test neutralization
    $vendor = Vendor::withoutTenantScope()->create([
        'org_id' => $orgA->id,
        'code' => 'VND-EXP',
        'name' => '=SUM(A1:A2) Vendor Malicious',
        'pay_days' => 30,
        'is_active' => true,
    ]);

    /** @var PurchaseRequestService $prService */
    $prService = app(PurchaseRequestService::class);
    /** @var GoodsReceiptService $grnService */
    $grnService = app(GoodsReceiptService::class);
    /** @var InvoiceManagementService $invService */
    $invService = app(InvoiceManagementService::class);

    $pr = $prService->create($orgA, $owner, [
        'department_id' => $deptA->id,
        'vendor_id' => $vendor->id,
        'buy_type' => 'goods',
        'title' => 'Pengadaan Kemasan Ekspor',
        'items' => [
            ['item_name' => '+CMD(Karton)', 'unit' => 'pcs', 'qty' => 10, 'unit_price' => 25_000],
        ],
    ], submitNow: true);

    /** @var PurchaseOrder $po */
    $po = PurchaseOrder::forOrganization($orgA->id)->where('pr_id', $pr->id)->firstOrFail();
    $poItem = $po->items()->firstOrFail();

    $grnService->recordReceipt($po, $orgA, $owner, [
        'rcv_at' => now()->toDateString(),
        'items' => [
            ['po_item_id' => $poItem->id, 'qty_rcv' => 10],
        ],
    ]);

    $invService->createManualInvoice($po, $orgA, $finance, [
        'inv_no' => 'INV-ACC-001',
        'inv_dt' => now()->toDateString(),
        'items' => [
            ['po_item_id' => $poItem->id, 'qty_bill' => 10, 'unit_price' => 25_000],
        ],
    ]);

    // Approver and Requester are forbidden from export page & download
    $this->actingAs($approver)->get(route('reports.export.index'))->assertForbidden();
    $this->actingAs($requester)->get(route('reports.export.index'))->assertForbidden();
    $this->actingAs($requester)
        ->get(route('reports.export.download', ['preset' => 'accurate', 'file_format' => 'csv']))
        ->assertForbidden();

    // Finance can view export preview page
    $this->actingAs($finance)->get(route('reports.export.index'))->assertOk();

    // Accurate CSV download includes UTF-8 BOM, headers, and neutralized formula payloads
    $accurateResponse = $this->actingAs($finance)
        ->get(route('reports.export.download', [
            'preset' => 'accurate',
            'file_format' => 'csv',
            'match_scope' => 'matched_only',
        ]))
        ->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff');

    $csvContent = $accurateResponse->streamedContent();
    expect(str_starts_with($csvContent, "\xEF\xBB\xBF"))->toBeTrue();
    expect($csvContent)->toContain('No. Faktur');
    expect($csvContent)->toContain("'=SUM(A1:A2) Vendor Malicious");
    expect($csvContent)->toContain("'+CMD(Karton)");

    // Mekari Jurnal, Xero, QuickBooks Excel (.xls) SpreadsheetML downloads produce valid XML with preset headers
    $jurnalXls = $this->actingAs($finance)
        ->get(route('reports.export.download', ['preset' => 'jurnal', 'file_format' => 'xls']))
        ->assertOk()
        ->streamedContent();
    expect($jurnalXls)->toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect($jurnalXls)->toContain('*BillNumber');
    expect($jurnalXls)->toContain('INV-ACC-001');

    $xeroCsv = $this->actingAs($finance)
        ->get(route('reports.export.download', ['preset' => 'xero', 'file_format' => 'csv']))
        ->assertOk()
        ->streamedContent();
    expect($xeroCsv)->toContain('*ContactName');
    expect($xeroCsv)->toContain('*AccountCode');

    $qbCsv = $this->actingAs($finance)
        ->get(route('reports.export.download', ['preset' => 'quickbooks', 'file_format' => 'csv']))
        ->assertOk()
        ->streamedContent();
    expect($qbCsv)->toContain('*BillNo');
    expect($qbCsv)->toContain('*Supplier');

    // Export action is permanently recorded in AuditLog
    expect(
        AuditLog::forOrganization($orgA->id)
            ->where('event', 'report.exported')
            ->exists()
    )->toBeTrue();

    // Tenant B export MUST NOT contain Tenant A invoices
    $tenantBCsv = $this->actingAs($otherTenant)
        ->get(route('reports.export.download', ['preset' => 'accurate', 'file_format' => 'csv']))
        ->assertOk()
        ->streamedContent();
    expect($tenantBCsv)->not->toContain('INV-ACC-001');
});
