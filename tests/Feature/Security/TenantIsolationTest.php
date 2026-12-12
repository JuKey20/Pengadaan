<?php

use App\Enums\OrganizationRole;
use App\Models\Department;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\User;
use App\Models\Vendor;
use App\Support\TenantContext;

test('global tenant scope isolates records between organizations', function () {
    $orgA = Organization::create(['name' => 'Org Alpha', 'slug' => 'org-alpha']);
    $orgB = Organization::create(['name' => 'Org Beta', 'slug' => 'org-beta']);

    /** @var TenantContext $tenant */
    $tenant = app(TenantContext::class);

    $tenant->runAs($orgA, function (): void {
        Department::create(['code' => 'OPS', 'name' => 'Alpha Ops']);
        Vendor::create(['code' => 'V1', 'name' => 'Alpha Supplier']);
    });

    $tenant->runAs($orgB, function (): void {
        Department::create(['code' => 'FIN', 'name' => 'Beta Finance']);
        Vendor::create(['code' => 'V2', 'name' => 'Beta Supplier']);
    });

    $tenant->runAs($orgA, function (): void {
        expect(Department::pluck('name')->all())->toBe(['Alpha Ops']);
        expect(Vendor::pluck('name')->all())->toBe(['Alpha Supplier']);
    });

    $tenant->runAs($orgB, function (): void {
        expect(Department::pluck('name')->all())->toBe(['Beta Finance']);
        expect(Vendor::pluck('name')->all())->toBe(['Beta Supplier']);
    });
});

test('user cannot switch to an organization they do not belong to', function () {
    $userA = User::factory()->create();
    $orgA = Organization::create(['name' => 'Org Alpha', 'slug' => 'org-alpha']);
    $orgB = Organization::create(['name' => 'Org Beta', 'slug' => 'org-beta']);

    OrganizationMember::create([
        'organization_id' => $orgA->id,
        'user_id' => $userA->id,
        'role' => OrganizationRole::Owner,
        'is_active' => true,
    ]);

    $userA->forceFill(['current_organization_id' => $orgA->id])->save();

    $this->actingAs($userA)
        ->post('/organizations/switch', ['organization_ulid' => $orgB->ulid])
        ->assertForbidden();

    expect($userA->fresh()?->current_organization_id)->toBe($orgA->id);
});

test('user can switch between organizations they belong to', function () {
    $user = User::factory()->create();
    $orgA = Organization::create(['name' => 'Org Alpha', 'slug' => 'org-alpha']);
    $orgB = Organization::create(['name' => 'Org Beta', 'slug' => 'org-beta']);

    foreach ([$orgA, $orgB] as $org) {
        OrganizationMember::create([
            'organization_id' => $org->id,
            'user_id' => $user->id,
            'role' => OrganizationRole::Admin,
            'is_active' => true,
        ]);
    }

    $user->forceFill(['current_organization_id' => $orgA->id])->save();

    $this->actingAs($user)
        ->post('/organizations/switch', ['organization_ulid' => $orgB->ulid])
        ->assertRedirect(route('dashboard'));

    expect($user->fresh()?->current_organization_id)->toBe($orgB->id);
});
