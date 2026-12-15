<?php

use App\Domain\Procurement\Services\PurchaseRequestService;
use App\Enums\OrganizationRole;
use App\Models\Department;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\Plan;
use App\Models\PurchaseOrder;
use App\Models\Subscription;
use App\Models\User;
use App\Models\Vendor;
use Database\Seeders\PlanSeeder;

test('expired trial enforces read-only mode on writes while keeping reads and accounting export accessible', function () {
    $this->seed(PlanSeeder::class);

    $owner = User::factory()->create();
    $org = Organization::create([
        'name' => 'PT Trial Habis',
        'slug' => 'pt-trial-habis',
        'is_demo' => false,
        'trial_end' => now()->subDay(),
    ]);
    $dept = Department::withoutTenantScope()->create([
        'org_id' => $org->id,
        'code' => 'OPS',
        'name' => 'Operasional',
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

    // Reads & Accounting Export remain accessible (200 OK)
    $this->actingAs($owner)->get(route('dashboard'))->assertOk();
    $this->actingAs($owner)->get(route('purchase-requests.index'))->assertOk();
    $this->actingAs($owner)->get(route('billing.index'))->assertOk();
    $this->actingAs($owner)
        ->get(route('reports.export.download', ['preset' => 'accurate', 'file_format' => 'csv']))
        ->assertOk();

    // Operational write mutations redirect to /billing with error
    $this->actingAs($owner)
        ->post(route('departments.store'), [
            'code' => 'FIN',
            'name' => 'Keuangan',
        ])
        ->assertRedirect(route('billing.index'))
        ->assertSessionHas('error');

    $this->actingAs($owner)
        ->post(route('team.invites.store'), [
            'email' => 'baru@example.com',
            'role' => OrganizationRole::Requester->value,
        ])
        ->assertRedirect(route('billing.index'))
        ->assertSessionHas('error');
});

test('plan quotas enforce max departments, max users, and max monthly POs', function () {
    $this->seed(PlanSeeder::class);

    $tinyPlan = Plan::create([
        'code' => 'micro_test',
        'name' => 'Micro Test',
        'max_users' => 1,
        'max_depts' => 1,
        'max_pos' => 1,
        'price_idr' => 100000,
        'price_usd' => 10,
        'is_active' => false,
    ]);

    $owner = User::factory()->create();
    $org = Organization::create([
        'name' => 'PT Kuota Ketat',
        'slug' => 'pt-kuota-ketat',
        'trial_end' => now()->addDays(14),
    ]);
    $dept = Department::withoutTenantScope()->create([
        'org_id' => $org->id,
        'code' => 'OPS',
        'name' => 'Operasional',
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
    Subscription::withoutTenantScope()->create([
        'org_id' => $org->id,
        'plan_id' => $tinyPlan->id,
        'gateway' => 'sandbox',
        'currency' => 'IDR',
        'status' => 'active',
        'start_at' => now(),
        'end_at' => now()->addDays(30),
    ]);
    $owner->forceFill(['curr_org_id' => $org->id])->save();

    // Already at 1/1 department -> adding a 2nd department is blocked
    $this->actingAs($owner)
        ->post(route('departments.store'), ['code' => 'MKT', 'name' => 'Marketing'])
        ->assertSessionHas('error');
    expect(Department::forOrganization($org->id)->count())->toBe(1);

    // Already at 1/1 user -> inviting a 2nd user is blocked
    $this->actingAs($owner)
        ->post(route('team.invites.store'), [
            'email' => 'second@example.com',
            'role' => OrganizationRole::Requester->value,
        ])
        ->assertSessionHas('error');

    // Issue 1st PO succeeds (1/1), 2nd PO hits monthly quota
    $vendor = Vendor::withoutTenantScope()->create([
        'org_id' => $org->id,
        'code' => 'VND-Q1',
        'name' => 'CV Kuota Supplier',
        'pay_days' => 14,
        'is_active' => true,
    ]);

    /** @var PurchaseRequestService $prService */
    $prService = app(PurchaseRequestService::class);
    $prService->create($org, $owner, [
        'department_id' => $dept->id,
        'vendor_id' => $vendor->id,
        'buy_type' => 'goods',
        'title' => 'PO Pertama',
        'items' => [
            ['item_name' => 'Barang A', 'unit' => 'pcs', 'qty' => 1, 'unit_price' => 50_000],
        ],
    ], submitNow: true);
    expect(PurchaseOrder::forOrganization($org->id)->count())->toBe(1);

    // 2nd PR without vendor approved -> manual issue PO blocked by quota
    $pr2 = $prService->create($org, $owner, [
        'department_id' => $dept->id,
        'buy_type' => 'goods',
        'title' => 'PO Kedua',
        'items' => [
            ['item_name' => 'Barang B', 'unit' => 'pcs', 'qty' => 1, 'unit_price' => 50_000],
        ],
    ], submitNow: true);

    $this->actingAs($owner)
        ->post(route('purchase-requests.issue-po', $pr2), [
            'vendor_id' => $vendor->id,
        ])
        ->assertSessionHas('error');
    expect(PurchaseOrder::forOrganization($org->id)->count())->toBe(1);
});
