<?php

use App\Enums\OrganizationRole;
use App\Models\Department;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\OrgInvite;
use App\Models\User;
use Illuminate\Support\Str;

test('owner can invite teammates and invited user can accept via secure token', function () {
    $owner = User::factory()->create();
    $invitee = User::factory()->create(['email' => 'newstaff@example.com']);
    $requester = User::factory()->create();

    $org = Organization::create(['name' => 'PT Tim Hebat', 'slug' => 'pt-tim-hebat']);
    $dept = Department::withoutTenantScope()->create([
        'org_id' => $org->id,
        'code' => 'OPS',
        'name' => 'Operasional',
    ]);

    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $owner->id, 'dept_id' => $dept->id, 'role' => OrganizationRole::Owner, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $requester->id, 'dept_id' => $dept->id, 'role' => OrganizationRole::Requester, 'is_active' => true]);

    $owner->forceFill(['curr_org_id' => $org->id])->save();
    $requester->forceFill(['curr_org_id' => $org->id])->save();

    // Requester cannot invite
    $this->actingAs($requester)->post('/team/invites', [
        'email' => 'someone@example.com',
        'role' => 'requester',
    ])->assertForbidden();

    // Owner creates invite
    $this->actingAs($owner)->post('/team/invites', [
        'email' => 'newstaff@example.com',
        'role' => 'finance',
        'department_id' => $dept->id,
    ])->assertRedirect();

    expect(OrgInvite::forOrganization($org)->count())->toBe(1);

    // Direct token acceptance flow
    $plainToken = Str::random(64);
    OrgInvite::withoutTenantScope()->create([
        'org_id' => $org->id,
        'dept_id' => $dept->id,
        'invited_by' => $owner->id,
        'email' => 'newstaff@example.com',
        'role' => OrganizationRole::Finance,
        'token_hash' => hash('sha256', $plainToken),
        'expires_at' => now()->addDays(7),
    ]);

    $this->actingAs($invitee)
        ->post("/invites/{$plainToken}/accept")
        ->assertRedirect(route('dashboard'));

    expect($invitee->fresh()?->curr_org_id)->toBe($org->id);
    expect($invitee->roleIn($org))->toBe(OrganizationRole::Finance);

    // Token replay must fail with 404 (already accepted)
    $this->actingAs($invitee)
        ->post("/invites/{$plainToken}/accept")
        ->assertNotFound();
});

test('owner can update organization settings while requester is forbidden', function () {
    $owner = User::factory()->create();
    $requester = User::factory()->create();
    $org = Organization::create(['name' => 'PT Awal', 'slug' => 'pt-awal']);

    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $owner->id, 'role' => OrganizationRole::Owner, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $requester->id, 'role' => OrganizationRole::Requester, 'is_active' => true]);

    $owner->forceFill(['curr_org_id' => $org->id])->save();
    $requester->forceFill(['curr_org_id' => $org->id])->save();

    $this->actingAs($requester)->get('/org-settings')->assertForbidden();

    $this->actingAs($owner)
        ->patch('/org-settings', [
            'name' => 'PT Baru Sejahtera',
            'currency' => 'USD',
            'locale' => 'en',
            'tax_lbl' => 'VAT',
            'tax_pct' => 8.5,
            'po_pfx' => 'POX',
            'pr_pfx' => 'PRX',
            'grn_pfx' => 'GRX',
            'budget_mode' => 'block',
            'tol_pct' => 2.5,
            'wa_driver' => 'fonnte',
            'slack_url' => 'https://hooks.slack.com/services/T00/B00/XXX',
        ])
        ->assertRedirect();

    $fresh = $org->fresh();
    expect($fresh?->name)->toBe('PT Baru Sejahtera');
    expect($fresh?->budget_mode)->toBe('block');
    expect((float) $fresh?->tol_pct)->toBe(2.5);
});
