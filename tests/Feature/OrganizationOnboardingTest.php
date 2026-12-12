<?php

use App\Enums\OrganizationRole;
use App\Models\AuditLog;
use App\Models\Department;
use App\Models\Organization;
use App\Models\Subscription;
use App\Models\User;
use Database\Seeders\DemoOrganizationSeeder;

test('new user can complete organization onboarding with 14-day trial and starter departments', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->post('/onboarding/organization', [
            'name' => 'PT Maju Bersama',
            'default_currency' => 'IDR',
            'default_locale' => 'id',
            'tax_label' => 'PPN',
            'default_tax_rate' => 11,
            'budget_enforcement_mode' => 'block',
        ])
        ->assertRedirect(route('dashboard'));

    $organization = Organization::where('name', 'PT Maju Bersama')->firstOrFail();

    expect($user->fresh()?->current_organization_id)->toBe($organization->id);
    expect($user->roleIn($organization))->toBe(OrganizationRole::Owner);
    expect(Department::forOrganization($organization)->count())->toBe(2);
    expect(Subscription::forOrganization($organization)->where('status', 'trialing')->count())->toBe(1);
    expect(AuditLog::forOrganization($organization)->where('event', 'organization.created')->count())->toBe(1);
});

test('user can switch locale between indonesian and english', function () {
    $user = User::factory()->create(['locale' => 'id']);

    $this->actingAs($user)
        ->from('/onboarding/organization')
        ->post('/locale', ['locale' => 'en'])
        ->assertRedirect('/onboarding/organization');

    expect($user->fresh()?->locale)->toBe('en');
});

test('demo organization seeder runs cleanly and is idempotent', function () {
    $this->seed(DemoOrganizationSeeder::class);
    $this->seed(DemoOrganizationSeeder::class);

    $org = Organization::where('slug', 'kopi-nusantara-ops')->firstOrFail();

    expect($org->departments()->withoutTenantScope()->count())->toBe(4);
    expect($org->vendors()->withoutTenantScope()->count())->toBe(2);
    expect($org->catalogItems()->withoutTenantScope()->count())->toBe(3);
    expect($org->purchaseRequests()->withoutTenantScope()->count())->toBe(2);
    expect($org->purchaseOrders()->withoutTenantScope()->count())->toBe(1);
    expect($org->vendorInvoices()->withoutTenantScope()->count())->toBe(1);
});
