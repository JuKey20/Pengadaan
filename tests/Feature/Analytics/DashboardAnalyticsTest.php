<?php

use App\Domain\Procurement\Services\GoodsReceiptService;
use App\Domain\Procurement\Services\InvoiceManagementService;
use App\Domain\Procurement\Services\PurchaseRequestService;
use App\Enums\OrganizationRole;
use App\Models\Budget;
use App\Models\Department;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\PurchaseOrder;
use App\Models\User;
use App\Models\Vendor;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

test('dashboard computes executive budget metrics, deferred analytics, and hides org audit logs from non-admin roles', function () {
    Storage::fake('local');
    Mail::fake();

    $owner = User::factory()->create();
    $finance = User::factory()->create();
    $requester = User::factory()->create();

    $org = Organization::create([
        'name' => 'PT Analitik Eksekutif',
        'slug' => 'pt-analitik-eksekutif',
        'tax_pct' => 0.00,
    ]);

    $deptOps = Department::withoutTenantScope()->create([
        'org_id' => $org->id,
        'code' => 'OPS',
        'name' => 'Operasional',
        'mgr_id' => $owner->id,
        'is_active' => true,
    ]);

    $deptMkt = Department::withoutTenantScope()->create([
        'org_id' => $org->id,
        'code' => 'MKT',
        'name' => 'Marketing',
        'mgr_id' => $owner->id,
        'is_active' => true,
    ]);

    Budget::withoutTenantScope()->create([
        'org_id' => $org->id,
        'dept_id' => $deptOps->id,
        'period_type' => 'monthly',
        'start_dt' => now()->startOfMonth()->toDateString(),
        'end_dt' => now()->endOfMonth()->toDateString(),
        'currency' => 'IDR',
        'alloc_amt' => 10_000_000,
    ]);

    Budget::withoutTenantScope()->create([
        'org_id' => $org->id,
        'dept_id' => $deptMkt->id,
        'period_type' => 'monthly',
        'start_dt' => now()->startOfMonth()->toDateString(),
        'end_dt' => now()->endOfMonth()->toDateString(),
        'currency' => 'IDR',
        'alloc_amt' => 5_000_000,
    ]);

    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $owner->id, 'dept_id' => $deptOps->id, 'role' => OrganizationRole::Owner, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $finance->id, 'dept_id' => $deptOps->id, 'role' => OrganizationRole::Finance, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $requester->id, 'dept_id' => $deptMkt->id, 'role' => OrganizationRole::Requester, 'is_active' => true]);

    $owner->forceFill(['curr_org_id' => $org->id])->save();
    $finance->forceFill(['curr_org_id' => $org->id])->save();
    $requester->forceFill(['curr_org_id' => $org->id])->save();

    $vendor = Vendor::withoutTenantScope()->create([
        'org_id' => $org->id,
        'code' => 'VND-DASH',
        'name' => 'PT Kopi Analitik',
        'pay_days' => 14,
        'is_active' => true,
    ]);

    /** @var PurchaseRequestService $prService */
    $prService = app(PurchaseRequestService::class);
    /** @var GoodsReceiptService $grnService */
    $grnService = app(GoodsReceiptService::class);
    /** @var InvoiceManagementService $invService */
    $invService = app(InvoiceManagementService::class);

    $pr = $prService->create($org, $owner, [
        'department_id' => $deptOps->id,
        'vendor_id' => $vendor->id,
        'buy_type' => 'goods',
        'title' => 'Pembelian Mesin Espresso',
        'items' => [
            ['item_name' => 'Mesin Espresso', 'unit' => 'unit', 'qty' => 1, 'unit_price' => 3_000_000],
        ],
    ], submitNow: true);

    /** @var PurchaseOrder $po */
    $po = PurchaseOrder::forOrganization($org->id)->where('pr_id', $pr->id)->firstOrFail();
    $poItem = $po->items()->firstOrFail();

    $grnService->recordReceipt($po, $org, $owner, [
        'rcv_at' => now()->toDateString(),
        'items' => [
            ['po_item_id' => $poItem->id, 'qty_rcv' => 1],
        ],
    ]);

    $invService->createManualInvoice($po, $org, $finance, [
        'inv_no' => 'INV-DASH-001',
        'inv_dt' => now()->toDateString(),
        'items' => [
            ['po_item_id' => $poItem->id, 'qty_bill' => 1, 'unit_price' => 3_000_000],
        ],
    ]);

    // Owner sees full company budget (15M allocated, 3M spent), audit logs, export permission, and deferred analytics
    $this->actingAs($owner)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('metrics.total_active_budget', 15_000_000)
            ->where('metrics.budget_spent', 3_000_000)
            ->where('metrics.budget_available', 12_000_000)
            ->where('canViewAuditLogs', true)
            ->where('canExportAccounting', true)
            ->missing('analytics')
            ->loadDeferredProps(fn (Assert $reload) => $reload
                ->has('analytics.monthly_spend', 6)
                ->has('analytics.department_utilization', 2)
                ->where('analytics.top_vendors.0.vendor_name', 'PT Kopi Analitik')
                ->where('analytics.top_vendors.0.total_spend', 3_000_000)
            )
        );

    // Finance can export accounting, but MUST NOT see org audit logs on dashboard
    $this->actingAs($finance)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('canViewAuditLogs', false)
            ->where('canExportAccounting', true)
            ->has('recentAuditLogs', 0)
        );

    // Requester in Marketing only sees Marketing budget (5M) and neither audit logs nor export
    $this->actingAs($requester)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('metrics.total_active_budget', 5_000_000)
            ->where('canViewAuditLogs', false)
            ->where('canExportAccounting', false)
            ->has('recentAuditLogs', 0)
        );
});
