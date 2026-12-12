<?php

use App\Domain\Budget\Exceptions\OverBudgetException;
use App\Domain\Budget\Services\BudgetGuardService;
use App\Enums\InvoiceMatchStatus;
use App\Enums\PurchaseOrderStatus;
use App\Enums\PurchaseRequestStatus;
use App\Enums\PurchaseType;
use App\Models\Budget;
use App\Models\Department;
use App\Models\Organization;
use App\Models\PurchaseOrder;
use App\Models\PurchaseRequest;
use App\Models\User;
use App\Models\Vendor;
use App\Models\VendorInvoice;

test('budget guard tracks committed on pending PR, releases on rejection, and transitions to spent on matched invoice', function () {
    $user = User::factory()->create();
    $org = Organization::create([
        'name' => 'PT Anggaran Aman',
        'slug' => 'pt-anggaran-aman',
        'budget_mode' => 'warn',
    ]);

    $dept = Department::withoutTenantScope()->create([
        'org_id' => $org->id,
        'code' => 'OPS',
        'name' => 'Operasional',
    ]);

    $vendor = Vendor::withoutTenantScope()->create([
        'org_id' => $org->id,
        'code' => 'V-01',
        'name' => 'Supplier Utama',
    ]);

    $budget = Budget::withoutTenantScope()->create([
        'org_id' => $org->id,
        'dept_id' => $dept->id,
        'period_type' => 'monthly',
        'start_dt' => now()->startOfMonth()->toDateString(),
        'end_dt' => now()->endOfMonth()->toDateString(),
        'currency' => 'IDR',
        'alloc_amt' => 10000000,
    ]);

    PurchaseRequest::withoutTenantScope()->create([
        'org_id' => $org->id,
        'pr_no' => 'PR-1',
        'req_uid' => $user->id,
        'dept_id' => $dept->id,
        'buy_type' => PurchaseType::Goods,
        'title' => 'PR Pending',
        'currency' => 'IDR',
        'subtotal' => 3000000,
        'total_amt' => 3000000,
        'status' => PurchaseRequestStatus::PendingApproval,
        'submit_at' => now(),
    ]);

    PurchaseRequest::withoutTenantScope()->create([
        'org_id' => $org->id,
        'pr_no' => 'PR-2',
        'req_uid' => $user->id,
        'dept_id' => $dept->id,
        'buy_type' => PurchaseType::Goods,
        'title' => 'PR Rejected',
        'currency' => 'IDR',
        'subtotal' => 4000000,
        'total_amt' => 4000000,
        'status' => PurchaseRequestStatus::Rejected,
        'submit_at' => now(),
    ]);

    $po = PurchaseOrder::withoutTenantScope()->create([
        'org_id' => $org->id,
        'po_no' => 'PO-1',
        'vendor_id' => $vendor->id,
        'dept_id' => $dept->id,
        'buy_type' => PurchaseType::Goods,
        'currency' => 'IDR',
        'subtotal' => 5000000,
        'total_amt' => 5000000,
        'status' => PurchaseOrderStatus::PartiallyReceived,
    ]);

    VendorInvoice::withoutTenantScope()->create([
        'org_id' => $org->id,
        'po_id' => $po->id,
        'vendor_id' => $vendor->id,
        'inv_no' => 'INV-1',
        'inv_dt' => now()->toDateString(),
        'currency' => 'IDR',
        'subtotal' => 2000000,
        'total_amt' => 2000000,
        'match_stat' => InvoiceMatchStatus::Matched,
    ]);

    /** @var BudgetGuardService $guard */
    $guard = app(BudgetGuardService::class);
    $summary = $guard->summarizeBudget($budget);

    expect($summary['allocated'])->toBe(10000000.0);
    expect($summary['committed'])->toBe(6000000.0);
    expect($summary['spent'])->toBe(2000000.0);
    expect($summary['available'])->toBe(2000000.0);

    $warnCheck = $guard->evaluateForSubmission($org, $dept, 2500000.0);
    expect($warnCheck->isOverBudget)->toBeTrue();
    expect($warnCheck->shouldBlock)->toBeFalse();

    $org->update(['budget_mode' => 'block']);
    expect(fn () => $guard->evaluateForSubmission($org, $dept, 2500000.0))
        ->toThrow(OverBudgetException::class);
});
