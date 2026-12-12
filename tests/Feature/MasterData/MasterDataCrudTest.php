<?php

use App\Enums\OrganizationRole;
use App\Models\ApprovalRule;
use App\Models\CatalogItem;
use App\Models\Department;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\User;
use App\Models\Vendor;

test('requester cannot create master data or approval rules while owner and finance can', function () {
    $owner = User::factory()->create();
    $finance = User::factory()->create();
    $requester = User::factory()->create();

    $org = Organization::create(['name' => 'PT RBAC Test', 'slug' => 'pt-rbac-test']);

    foreach ([[$owner, OrganizationRole::Owner], [$finance, OrganizationRole::Finance], [$requester, OrganizationRole::Requester]] as [$user, $role]) {
        OrganizationMember::create([
            'organization_id' => $org->id,
            'user_id' => $user->id,
            'role' => $role,
            'is_active' => true,
        ]);
        $user->forceFill(['current_organization_id' => $org->id])->save();
    }

    // Requester is blocked from creating departments, vendors, catalog items, and approval rules
    $this->actingAs($requester)->post('/departments', ['code' => 'OPS', 'name' => 'Ops'])->assertForbidden();
    $this->actingAs($requester)->post('/vendors', ['code' => 'V1', 'name' => 'Vendor A', 'payment_terms_days' => 14])->assertForbidden();
    $this->actingAs($requester)->post('/catalog-items', [
        'name' => 'Paper Cup',
        'unit' => 'dus',
        'purchase_type' => 'goods',
        'last_unit_price' => 100000,
    ])->assertForbidden();

    // Finance can create departments, vendors, and catalog items, but NOT approval rules
    $this->actingAs($finance)->post('/departments', [
        'code' => 'OPS',
        'name' => 'Operasional',
        'manager_user_id' => $owner->id,
    ])->assertRedirect();

    $this->actingAs($finance)->post('/vendors', [
        'code' => 'V1',
        'name' => 'Vendor A',
        'payment_terms_days' => 14,
    ])->assertRedirect();

    $vendor = Vendor::forOrganization($org)->firstOrFail();

    $this->actingAs($finance)->post('/catalog-items', [
        'sku' => 'SVC-01',
        'name' => 'Maintenance AC',
        'unit' => 'unit',
        'purchase_type' => 'service',
        'default_vendor_id' => $vendor->id,
        'last_unit_price' => 150000,
    ])->assertRedirect();

    $this->actingAs($finance)->post('/approval-rules', [
        'name' => 'Rule 1',
        'min_amount' => 0,
        'priority' => 10,
        'steps' => [['approver_type' => 'department_manager']],
    ])->assertForbidden();

    // Owner can create approval rules
    $this->actingAs($owner)->post('/approval-rules', [
        'name' => 'Rule 1',
        'min_amount' => 0,
        'priority' => 10,
        'steps' => [
            ['approver_type' => 'department_manager'],
            ['approver_type' => 'role_finance'],
        ],
    ])->assertRedirect();

    expect(Department::forOrganization($org)->count())->toBe(1);
    expect(CatalogItem::forOrganization($org)->count())->toBe(1);
    expect(ApprovalRule::forOrganization($org)->count())->toBe(1);
});

test('scoped visibility restricts requester to own department and allows approver across multiple managed departments', function () {
    $approver = User::factory()->create();
    $requester = User::factory()->create();
    $org = Organization::create(['name' => 'PT Cabang', 'slug' => 'pt-cabang']);

    $deptA = Department::withoutTenantScope()->create(['organization_id' => $org->id, 'code' => 'JKT', 'name' => 'Cabang Jakarta', 'manager_user_id' => $approver->id]);
    $deptB = Department::withoutTenantScope()->create(['organization_id' => $org->id, 'code' => 'BDG', 'name' => 'Cabang Bandung']);
    $deptC = Department::withoutTenantScope()->create(['organization_id' => $org->id, 'code' => 'SBY', 'name' => 'Cabang Surabaya']);

    $deptB->managers()->attach($approver->id, ['organization_id' => $org->id]);

    OrganizationMember::create([
        'organization_id' => $org->id,
        'user_id' => $approver->id,
        'department_id' => $deptA->id,
        'role' => OrganizationRole::Approver,
        'is_active' => true,
    ]);

    OrganizationMember::create([
        'organization_id' => $org->id,
        'user_id' => $requester->id,
        'department_id' => $deptA->id,
        'role' => OrganizationRole::Requester,
        'is_active' => true,
    ]);

    expect($requester->accessibleDepartmentIds($org))->toBe([$deptA->id]);
    expect($approver->accessibleDepartmentIds($org))->toEqualCanonicalizing([$deptA->id, $deptB->id]);
    expect($approver->accessibleDepartmentIds($org))->not->toContain($deptC->id);
});
