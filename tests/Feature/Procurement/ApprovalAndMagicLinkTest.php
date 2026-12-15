<?php

use App\Domain\Procurement\Services\ApprovalNotificationService;
use App\Domain\Procurement\Services\PurchaseRequestService;
use App\Enums\OrganizationRole;
use App\Enums\PurchaseRequestStatus;
use App\Mail\ApprovalRequestMail;
use App\Models\ApprovalRule;
use App\Models\ApprovalRuleStep;
use App\Models\Department;
use App\Models\MagicActionToken;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\User;
use Illuminate\Support\Facades\Mail;

test('multi-level approval progresses via 1-click magic link without login, prevents replay, and enforces anti self-approval', function () {
    Mail::fake();

    $owner = User::factory()->create();
    $finance = User::factory()->create();
    $manager = User::factory()->create();
    $requester = User::factory()->create();

    $org = Organization::create([
        'name' => 'PT Approval Cepat',
        'slug' => 'pt-approval-cepat',
        'tax_pct' => 11.00,
    ]);

    $dept = Department::withoutTenantScope()->create([
        'org_id' => $org->id,
        'code' => 'CKT',
        'name' => 'Central Kitchen',
        'mgr_id' => $manager->id,
        'is_active' => true,
    ]);

    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $owner->id, 'dept_id' => $dept->id, 'role' => OrganizationRole::Owner, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $finance->id, 'dept_id' => $dept->id, 'role' => OrganizationRole::Finance, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $manager->id, 'dept_id' => $dept->id, 'role' => OrganizationRole::Approver, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $requester->id, 'dept_id' => $dept->id, 'role' => OrganizationRole::Requester, 'is_active' => true]);

    $rule = ApprovalRule::withoutTenantScope()->create([
        'org_id' => $org->id,
        'name' => 'Two-Step Large Rule',
        'min_amt' => 0,
        'priority' => 10,
        'is_active' => true,
    ]);
    ApprovalRuleStep::create(['rule_id' => $rule->id, 'step_no' => 1, 'aprv_type' => 'department_manager']);
    ApprovalRuleStep::create(['rule_id' => $rule->id, 'step_no' => 2, 'aprv_type' => 'role_finance']);

    /** @var PurchaseRequestService $prService */
    $prService = app(PurchaseRequestService::class);
    /** @var ApprovalNotificationService $notifier */
    $notifier = app(ApprovalNotificationService::class);

    $pr = $prService->create($org, $requester, [
        'department_id' => $dept->id,
        'buy_type' => 'goods',
        'title' => 'Restock Bahan Baku Bulanan',
        'items' => [
            ['item_name' => 'Biji Kopi Gayo', 'unit' => 'kg', 'qty' => 20, 'unit_price' => 200000],
        ],
    ], submitNow: true);

    $steps = $pr->approvalSteps()->orderBy('step_no')->get();
    expect($steps)->toHaveCount(2);
    expect($steps[0]->aprv_uid)->toBe($manager->id);
    expect($steps[1]->aprv_uid)->toBe($finance->id);

    // Step 1 email was sent to manager
    Mail::assertSent(ApprovalRequestMail::class, fn (ApprovalRequestMail $mail): bool => $mail->hasTo($manager->email));

    $step1Url = $notifier->getDevApprovalUrl($steps[0]->id);
    expect($step1Url)->not->toBeNull();
    $step1Token = basename((string) parse_url((string) $step1Url, PHP_URL_PATH));

    // Guest (no login!) opens magic link and approves step 1
    $this->get("/approve/{$step1Token}")->assertOk();
    $this->post("/approve/{$step1Token}", ['decision' => 'approve'])
        ->assertRedirect("/approve/{$step1Token}");

    $steps[0]->refresh();
    expect($steps[0]->status)->toBe('approved');
    expect($steps[0]->via)->toBe('magic_link');

    // Replay of used step 1 token must not re-process
    $tokenRecord = MagicActionToken::withoutTenantScope()
        ->where('token_hash', hash('sha256', $step1Token))
        ->first();
    expect($tokenRecord?->isUsed())->toBeTrue();

    // Step 2 link is now active for finance
    $step2Url = $notifier->getDevApprovalUrl($steps[1]->id);
    expect($step2Url)->not->toBeNull();
    $step2Token = basename((string) parse_url((string) $step2Url, PHP_URL_PATH));

    $this->post("/approve/{$step2Token}", ['decision' => 'approve'])
        ->assertRedirect("/approve/{$step2Token}");

    $pr->refresh();
    expect($pr->status)->toBe(PurchaseRequestStatus::Approved);
    expect($pr->aprv_at)->not->toBeNull();

    // Anti self-approval: when manager submits PR, step 1 (department_manager) is skipped -> goes directly to finance
    $managerPr = $prService->create($org, $manager, [
        'department_id' => $dept->id,
        'buy_type' => 'goods',
        'title' => 'Pengajuan dari Manajer Sendiri',
        'items' => [
            ['item_name' => 'Timbangan Digital', 'unit' => 'unit', 'qty' => 1, 'unit_price' => 500000],
        ],
    ], submitNow: true);

    $managerSteps = $managerPr->approvalSteps()->get();
    expect($managerSteps)->toHaveCount(1);
    expect($managerSteps[0]->aprv_uid)->toBe($finance->id);
});

test('sole active owner auto-approves PR safely when no other owner or admin exists', function () {
    Mail::fake();

    $soloOwner = User::factory()->create();
    $org = Organization::create(['name' => 'PT Solo Owner', 'slug' => 'pt-solo-owner']);
    $dept = Department::withoutTenantScope()->create([
        'org_id' => $org->id,
        'code' => 'HQ',
        'name' => 'Headquarters',
        'mgr_id' => $soloOwner->id,
        'is_active' => true,
    ]);
    OrganizationMember::create([
        'org_id' => $org->id,
        'user_id' => $soloOwner->id,
        'dept_id' => $dept->id,
        'role' => OrganizationRole::Owner,
        'is_active' => true,
    ]);

    /** @var PurchaseRequestService $prService */
    $prService = app(PurchaseRequestService::class);
    $pr = $prService->create($org, $soloOwner, [
        'department_id' => $dept->id,
        'buy_type' => 'service',
        'title' => 'Langganan Domain Tahunan',
        'items' => [
            ['item_name' => 'Domain .com', 'unit' => 'tahun', 'qty' => 1, 'unit_price' => 250000],
        ],
    ], submitNow: true);

    expect($pr->status)->toBe(PurchaseRequestStatus::Approved);
    expect($pr->aprv_at)->not->toBeNull();
});
