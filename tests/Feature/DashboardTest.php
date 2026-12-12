<?php

use App\Enums\OrganizationRole;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\User;

test('guests are redirected to the login page', function () {
    $response = $this->get(route('dashboard'));
    $response->assertRedirect(route('login'));
});

test('authenticated users without organization are redirected to onboarding', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $this->get(route('dashboard'))->assertRedirect(route('onboarding.organization.create'));
});

test('authenticated users with organization can visit the dashboard', function () {
    $user = User::factory()->create();
    $organization = Organization::create([
        'name' => 'PT Uji Coba',
        'slug' => 'pt-uji-coba',
    ]);

    OrganizationMember::create([
        'organization_id' => $organization->id,
        'user_id' => $user->id,
        'role' => OrganizationRole::Owner,
        'is_active' => true,
    ]);

    $user->forceFill(['current_organization_id' => $organization->id])->save();

    $this->actingAs($user)
        ->get(route('dashboard'))
        ->assertOk();
});
