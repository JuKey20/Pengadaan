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
        'budget_enforcement_mode' => 'warn',
    ]);

    $dept = Department::withoutTenantScope()->create([
        'organization_id' => $org->id,
        'code' => 'OPS',
        'name' => 'Operasional',
    ]);

    $vendor = Vendor::withoutTenantScope()->create([
        'organization_id' => $org->id,
        'code' => 'V-01',
        'name' => 'Supplier Utama',
    ]);

    $budget = Budget::withoutTenantScope()->create([
        'organization_id' => $org->id,
        'department_id' => $dept->id,
        'period_type' => 'monthly',
        'period_start' => now()->startOfMonth()->toDateString(),
        'period_end' => now()->endOfMonth()->toDateString(),
        'currency' => 'IDR',
        'allocated_amount' => 10000000,
    ]);

    // Pending PR reserves 3,000,000 as committed
    PurchaseRequest::withoutTenantScope()->create([
        'organization_id' => $org->id,
        'pr_number' => 'PR-1',
        'requester_id' => $user->id,
        'department_id' => $dept->id,
        'purchase_type' => PurchaseType::Goods,
        'title' => 'PR Pending',
        'currency' => 'IDR',
        'subtotal' => 3000000,
        'total_amount' => 3000000,
        'status' => PurchaseRequestStatus::PendingApproval,
        'submitted_at' => now(),
    ]);

    // Rejected PR must NOT consume committed budget
    PurchaseRequest::withoutTenantScope()->create([
        'organization_id' => $org->id,
        'pr_number' => 'PR-2',
        'requester_id' => $user->id,
        'department_id' => $dept->id,
        'purchase_type' => PurchaseType::Goods,
        'title' => 'PR Rejected',
        'currency' => 'IDR',
        'subtotal' => 4000000,
        'total_amount' => 4000000,
        'status' => PurchaseRequestStatus::Rejected,
        'submitted_at' => now(),
    ]);

    // Open PO of 5,000,000 with a matched invoice of 2,000,000 => 3,000,000 still committed + 2,000,000 spent
    $po = PurchaseOrder::withoutTenantScope()->create([
        'organization_id' => $org->id,
        'po_number' => 'PO-1',
        'vendor_id' => $vendor->id,
        'department_id' => $dept->id,
        'purchase_type' => PurchaseType::Goods,
        'currency' => 'IDR',
        'subtotal' => 5000000,
        'total_amount' => 5000000,
        'status' => PurchaseOrderStatus::PartiallyReceived,
    ]);

    VendorInvoice::withoutTenantScope()->create([
        'organization_id' => $org->id,
        'purchase_order_id' => $po->id,
        'vendor_id' => $vendor->id,
        'invoice_number' => 'INV-1',
        'invoice_date' => now()->toDateString(),
        'currency' => 'IDR',
        'subtotal' => 2000000,
        'total_amount' => 2000000,
        'match_status' => InvoiceMatchStatus::Matched,
    ]);

    /** @var BudgetGuardService $guard */
    $guard = app(BudgetGuardService::class);
    $summary = $guard->summarizeBudget($budget);

    expect($summary['allocated'])->toBe(10000000.0);
    expect($summary['committed'])->toBe(6000000.0);
    expect($summary['spent'])->toBe(2000000.0);
    expect($summary['available'])->toBe(2000000.0);

    // Warn mode flags over-budget without throwing
    $warnCheck = $guard->evaluateForSubmission($org, $dept, 2500000.0);
    expect($warnCheck->isOverBudget)->toBeTrue();
    expect($warnCheck->shouldBlock)->toBeFalse();

    // Block mode throws OverBudgetException
    $org->update(['budget_enforcement_mode' => 'block']);
    expect(fn () => $guard->evaluateForSubmission($org, $dept, 2500000.0))
        ->toThrow(OverBudgetException::class);
});
