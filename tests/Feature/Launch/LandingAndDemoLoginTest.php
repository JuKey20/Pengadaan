<?php

use App\Enums\OrganizationRole;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\User;
use Database\Seeders\PlanSeeder;
use Inertia\Testing\AssertableInertia as Assert;

test('landing page renders bilingual pricing from plans table and 1-click demo login + role switcher work safely', function () {
    $this->seed(PlanSeeder::class);

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('welcome')
            ->has('plans', 3)
            ->where('plans.0.code', 'starter')
            ->where('plans.1.code', 'growth')
            ->where('plans.2.code', 'scale')
        );

    // 1-Click Instant Demo Login automatically seeds demo org and signs in as demo owner
    $this->post(route('demo.login'))
        ->assertRedirect(route('dashboard'));

    $this->assertAuthenticated();
    expect(auth()->user()?->email)->toBe('owner@kopinusantara.demo');

    // Switch role inside demo workspace works for whitelisted demo roles
    $this->post(route('demo.switch-role'), ['role' => 'finance'])
        ->assertRedirect(route('dashboard'));
    expect(auth()->user()?->email)->toBe('finance@kopinusantara.demo');

    $this->post(route('demo.switch-role'), ['role' => 'approver'])
        ->assertRedirect(route('dashboard'));
    expect(auth()->user()?->email)->toBe('manager@kopinusantara.demo');

    // Non-demo workspace CANNOT call demo role switcher (403)
    $realOwner = User::factory()->create();
    $realOrg = Organization::create([
        'name' => 'PT Produksi Nyata',
        'slug' => 'pt-produksi-nyata',
        'is_demo' => false,
        'trial_end' => now()->addDays(14),
    ]);
    OrganizationMember::create([
        'org_id' => $realOrg->id,
        'user_id' => $realOwner->id,
        'role' => OrganizationRole::Owner,
        'is_active' => true,
    ]);
    $realOwner->forceFill(['curr_org_id' => $realOrg->id])->save();

    $this->actingAs($realOwner)
        ->post(route('demo.switch-role'), ['role' => 'finance'])
        ->assertForbidden();
});
