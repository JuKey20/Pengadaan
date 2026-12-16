<?php

use App\Enums\OrganizationRole;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\User;
use Database\Seeders\PlanSeeder;
use Inertia\Testing\AssertableInertia as Assert;

test('guest is redirected to login when visiting user guide', function () {
    $this->get(route('guide.index'))->assertRedirect(route('login'));
});

test('every organization role can access the interactive user guide', function (OrganizationRole $role) {
    $this->seed(PlanSeeder::class);

    $user = User::factory()->create();
    $org = Organization::create([
        'name' => 'PT Panduan '.$role->value,
        'slug' => 'pt-panduan-'.$role->value,
        'is_demo' => false,
        'trial_end' => now()->addDays(14),
    ]);

    OrganizationMember::create([
        'org_id' => $org->id,
        'user_id' => $user->id,
        'role' => $role,
        'is_active' => true,
    ]);

    $user->forceFill(['curr_org_id' => $org->id])->save();

    $this->actingAs($user)
        ->get(route('guide.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('guide/index')
            ->where('tenant.role', $role->value)
        );
})->with([
    'owner' => [OrganizationRole::Owner],
    'admin' => [OrganizationRole::Admin],
    'finance' => [OrganizationRole::Finance],
    'approver' => [OrganizationRole::Approver],
    'requester' => [OrganizationRole::Requester],
]);

test('user guide remains accessible in post-trial read-only mode', function () {
    $this->seed(PlanSeeder::class);

    $user = User::factory()->create();
    $org = Organization::create([
        'name' => 'PT Panduan ReadOnly',
        'slug' => 'pt-panduan-readonly',
        'is_demo' => false,
        'trial_end' => now()->subDays(2),
    ]);

    OrganizationMember::create([
        'org_id' => $org->id,
        'user_id' => $user->id,
        'role' => OrganizationRole::Requester,
        'is_active' => true,
    ]);

    $user->forceFill(['curr_org_id' => $org->id])->save();

    $this->actingAs($user)
        ->get(route('guide.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('guide/index')
            ->where('tenant.is_read_only', true)
        );
});
