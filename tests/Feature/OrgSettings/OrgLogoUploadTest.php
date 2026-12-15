<?php

use App\Enums\OrganizationRole;
use App\Models\AuditLog;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('owner can upload, view, replace, and delete company logo with tenant isolation and audit logs', function () {
    Storage::fake('local');

    $owner = User::factory()->create();
    $requester = User::factory()->create();
    $otherOwner = User::factory()->create();

    $orgA = Organization::create(['name' => 'PT Alpha Procurement', 'slug' => 'pt-alpha-procurement']);
    $orgB = Organization::create(['name' => 'PT Beta Procurement', 'slug' => 'pt-beta-procurement']);

    OrganizationMember::create(['org_id' => $orgA->id, 'user_id' => $owner->id, 'role' => OrganizationRole::Owner, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $orgA->id, 'user_id' => $requester->id, 'role' => OrganizationRole::Requester, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $orgB->id, 'user_id' => $otherOwner->id, 'role' => OrganizationRole::Owner, 'is_active' => true]);

    $owner->forceFill(['curr_org_id' => $orgA->id])->save();
    $requester->forceFill(['curr_org_id' => $orgA->id])->save();
    $otherOwner->forceFill(['curr_org_id' => $orgB->id])->save();

    // Requester is forbidden from uploading
    $this->actingAs($requester)
        ->post('/org-settings/logo', [
            'logo' => UploadedFile::fake()->image('logo.png', 400, 200),
        ])
        ->assertForbidden();

    // SVG upload is rejected by validation
    $this->actingAs($owner)
        ->post('/org-settings/logo', [
            'logo' => UploadedFile::fake()->createWithContent('bad.svg', '<svg></svg>'),
        ])
        ->assertSessionHasErrors('logo');

    // Owner uploads valid PNG -> resized & stored as WebP + PNG fallback
    $this->actingAs($owner)
        ->post('/org-settings/logo', [
            'logo' => UploadedFile::fake()->image('company-logo.png', 1000, 500),
        ])
        ->assertRedirect();

    $orgA->refresh();
    $firstPath = $orgA->logo_path;

    expect($firstPath)->not->toBeNull();
    expect((string) $firstPath)->toStartWith("orgs/{$orgA->id}/logo/");
    expect((string) $firstPath)->toEndWith('.webp');
    Storage::disk('local')->assertExists((string) $firstPath);
    Storage::disk('local')->assertExists(str_replace('.webp', '.png', (string) $firstPath));

    // Active tenant member can fetch logo with nosniff header
    $this->actingAs($owner)
        ->get(route('media.org-logo', ['orgUlid' => $orgA->ulid]))
        ->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff');

    // Different tenant cannot access orgA logo (tenant isolation)
    $this->actingAs($otherOwner)
        ->get(route('media.org-logo', ['orgUlid' => $orgA->ulid]))
        ->assertForbidden();

    // Replacing logo removes old file and stores new one
    $this->actingAs($owner)
        ->post('/org-settings/logo', [
            'logo' => UploadedFile::fake()->image('company-logo-v2.jpg', 800, 400),
        ])
        ->assertRedirect();

    $orgA->refresh();
    $secondPath = $orgA->logo_path;

    expect($secondPath)->not->toBe($firstPath);
    Storage::disk('local')->assertMissing((string) $firstPath);
    Storage::disk('local')->assertExists((string) $secondPath);

    // Deleting logo cleans storage and clears column
    $this->actingAs($owner)
        ->delete('/org-settings/logo')
        ->assertRedirect();

    $orgA->refresh();
    expect($orgA->logo_path)->toBeNull();
    Storage::disk('local')->assertMissing((string) $secondPath);

    // Audit trail recorded both update and deletion
    expect(AuditLog::withoutTenantScope()->where('org_id', $orgA->id)->where('event', 'organization.logo_updated')->count())->toBe(2);
    expect(AuditLog::withoutTenantScope()->where('org_id', $orgA->id)->where('event', 'organization.logo_deleted')->count())->toBe(1);
});
