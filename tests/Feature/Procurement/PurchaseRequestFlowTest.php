<?php

use App\Domain\Budget\Services\BudgetGuardService;
use App\Enums\OrganizationRole;
use App\Enums\PurchaseRequestStatus;
use App\Models\ApprovalRule;
use App\Models\ApprovalRuleStep;
use App\Models\Budget;
use App\Models\Department;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\PurchaseRequest;
use App\Models\User;
use Illuminate\Support\Facades\Mail;

test('requester can create draft, submit hybrid PR, respect budget guardrails, and duplicate rejected PR', function () {
    Mail::fake();

    $owner = User::factory()->create();
    $manager = User::factory()->create();
    $requester = User::factory()->create();

    $org = Organization::create([
        'name' => 'PT Uji Pengadaan',
        'slug' => 'pt-uji-pengadaan',
        'tax_pct' => 11.00,
        'budget_mode' => 'block',
    ]);

    $dept = Department::withoutTenantScope()->create([
        'org_id' => $org->id,
        'code' => 'OPS',
        'name' => 'Operasional',
        'mgr_id' => $manager->id,
        'is_active' => true,
    ]);

    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $owner->id, 'dept_id' => $dept->id, 'role' => OrganizationRole::Owner, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $manager->id, 'dept_id' => $dept->id, 'role' => OrganizationRole::Approver, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $requester->id, 'dept_id' => $dept->id, 'role' => OrganizationRole::Requester, 'is_active' => true]);

    $owner->forceFill(['curr_org_id' => $org->id])->save();
    $manager->forceFill(['curr_org_id' => $org->id])->save();
    $requester->forceFill(['curr_org_id' => $org->id])->save();

    $budget = Budget::withoutTenantScope()->create([
        'org_id' => $org->id,
        'dept_id' => $dept->id,
        'period_type' => 'monthly',
        'start_dt' => now()->startOfMonth()->toDateString(),
        'end_dt' => now()->endOfMonth()->toDateString(),
        'currency' => 'IDR',
        'alloc_amt' => 5000000,
    ]);

    $rule = ApprovalRule::withoutTenantScope()->create([
        'org_id' => $org->id,
        'name' => 'Default Manager Rule',
        'min_amt' => 0,
        'priority' => 10,
        'is_active' => true,
    ]);
    ApprovalRuleStep::create(['rule_id' => $rule->id, 'step_no' => 1, 'aprv_type' => 'department_manager']);

    // 1. Over-budget submission in block mode must be rejected with validation error
    $this->actingAs($requester)
        ->post('/purchase-requests', [
            'department_id' => $dept->id,
            'buy_type' => 'goods',
            'title' => 'Mesin Espresso Melebihi Anggaran',
            'submit_now' => true,
            'items' => [
                [
                    'item_name' => 'Espresso Machine',
                    'unit' => 'unit',
                    'qty' => 1,
                    'unit_price' => 6000000,
                ],
            ],
        ])
        ->assertSessionHasErrors('department_id');

    // 2. Valid submission creates PR, commits budget, and assigns manager step
    $this->actingAs($requester)
        ->post('/purchase-requests', [
            'department_id' => $dept->id,
            'buy_type' => 'service',
            'title' => 'Servis AC Cabang Bulanan',
            'reason' => 'Perawatan rutin',
            'submit_now' => true,
            'items' => [
                [
                    'item_name' => 'Cuci AC Split',
                    'unit' => 'unit',
                    'qty' => 10,
                    'unit_price' => 100000,
                ],
            ],
        ])
        ->assertRedirect();

    $pr = PurchaseRequest::forOrganization($org->id)->latest('id')->first();
    expect($pr)->not->toBeNull();
    expect($pr?->status)->toBe(PurchaseRequestStatus::PendingApproval);
    expect((float) $pr?->subtotal)->toBe(1000000.0);
    expect((float) $pr?->tax_amt)->toBe(110000.0);
    expect((float) $pr?->total_amt)->toBe(1110000.0);
    expect($pr?->approvalSteps()->count())->toBe(1);

    $budgetSummary = app(BudgetGuardService::class)->summarizeBudget($budget);
    expect($budgetSummary['committed'])->toBe(1110000.0);

    // 3. Manager rejects PR -> committed budget is released back to 0
    $step = $pr?->approvalSteps()->firstOrFail();
    $this->actingAs($manager)
        ->post("/approvals/{$step?->id}/decide", [
            'decision' => 'reject',
            'note' => 'Harga per unit masih terlalu tinggi, mohon negosiasi.',
        ])
        ->assertRedirect();

    $pr?->refresh();
    expect($pr?->status)->toBe(PurchaseRequestStatus::Rejected);

    $releasedSummary = app(BudgetGuardService::class)->summarizeBudget($budget);
    expect($releasedSummary['committed'])->toBe(0.0);

    // 4. Requester duplicates rejected PR into a new editable draft
    $this->actingAs($requester)
        ->post("/purchase-requests/{$pr?->ulid}/duplicate")
        ->assertRedirect();

    $duplicated = PurchaseRequest::forOrganization($org->id)
        ->where('id', '!=', $pr?->id)
        ->latest('id')
        ->first();

    expect($duplicated)->not->toBeNull();
    expect($duplicated?->status)->toBe(PurchaseRequestStatus::Draft);
    expect($duplicated?->title)->toBe('Servis AC Cabang Bulanan');
    expect($duplicated?->items()->count())->toBe(1);
});
