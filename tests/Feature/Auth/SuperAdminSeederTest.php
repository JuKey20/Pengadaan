<?php

use App\Enums\OrganizationRole;
use App\Models\Organization;
use App\Models\User;
use Database\Seeders\SuperAdminSeeder;
use Illuminate\Support\Facades\Hash;

test('superadmin seeder creates verified owner account idempotently and allows login', function () {
    $this->seed(SuperAdminSeeder::class);
    $this->seed(SuperAdminSeeder::class);

    $users = User::query()->where('email', 'superadmin@pengadaan.local')->get();
    expect($users)->toHaveCount(1);

    $superAdmin = $users->first();
    expect($superAdmin)->not->toBeNull();
    expect($superAdmin?->email_verified_at)->not->toBeNull();
    expect(Hash::check('Admin12345!', (string) $superAdmin?->password))->toBeTrue();

    $org = Organization::query()->orderBy('id')->first();
    expect($org)->not->toBeNull();
    expect($superAdmin?->curr_org_id)->toBe($org?->id);
    expect($superAdmin?->roleIn($org))->toBe(OrganizationRole::Owner);

    $this->actingAs($superAdmin)
        ->get('/dashboard')
        ->assertOk();
});
