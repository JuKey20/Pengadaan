<?php

use App\Domain\Billing\Services\SubscriptionGuardService;
use App\Enums\OrganizationRole;
use App\Models\AuditLog;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\User;
use Database\Seeders\PlanSeeder;

test('billing enforces owner/admin RBAC, sandbox checkout unlocks expired trial, and webhooks verify HMAC signatures', function () {
    $this->seed(PlanSeeder::class);

    $owner = User::factory()->create();
    $admin = User::factory()->create();
    $finance = User::factory()->create();

    $org = Organization::create([
        'name' => 'PT Billing Uji',
        'slug' => 'pt-billing-uji',
        'trial_end' => now()->subDays(2),
    ]);

    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $owner->id, 'role' => OrganizationRole::Owner, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $admin->id, 'role' => OrganizationRole::Admin, 'is_active' => true]);
    OrganizationMember::create(['org_id' => $org->id, 'user_id' => $finance->id, 'role' => OrganizationRole::Finance, 'is_active' => true]);

    foreach ([$owner, $admin, $finance] as $u) {
        $u->forceFill(['curr_org_id' => $org->id])->save();
    }

    // RBAC: Owner & Admin can view /billing, Finance is 403
    $this->actingAs($owner)->get(route('billing.index'))->assertOk();
    $this->actingAs($admin)->get(route('billing.index'))->assertOk();
    $this->actingAs($finance)->get(route('billing.index'))->assertForbidden();

    // Only Owner can initiate checkout (Admin is 403)
    $this->actingAs($admin)
        ->post(route('billing.checkout'), [
            'plan_code' => 'growth',
            'gateway' => 'sandbox',
            'currency' => 'IDR',
        ])
        ->assertForbidden();

    /** @var SubscriptionGuardService $guard */
    $guard = app(SubscriptionGuardService::class);
    expect($guard->isReadOnly($org))->toBeTrue();

    // Owner activates Growth via sandbox -> unlocks Read-Only Mode & logs AuditLog
    $this->actingAs($owner)
        ->post(route('billing.checkout'), [
            'plan_code' => 'growth',
            'gateway' => 'midtrans',
            'currency' => 'IDR',
        ])
        ->assertRedirect(route('billing.index'))
        ->assertSessionHas('success');

    expect($guard->isReadOnly($org))->toBeFalse();
    expect(
        AuditLog::forOrganization($org->id)
            ->where('event', 'subscription.activated')
            ->exists()
    )->toBeTrue();

    // Midtrans webhook rejects invalid signature and accepts valid SHA-512 signature
    config()->set('services.midtrans.server_key', 'test-midtrans-secret');

    $this->postJson(route('webhooks.midtrans'), [
        'order_id' => 'PGD-FAKE',
        'status_code' => '200',
        'gross_amount' => '2490000.00',
        'signature_key' => 'invalid-sig',
        'transaction_status' => 'settlement',
        'custom_field1' => (string) $org->id,
        'custom_field2' => 'scale',
    ])->assertUnauthorized();

    $validMidtransSig = hash('sha512', 'PGD-LIVE-001'.'200'.'2490000.00'.'test-midtrans-secret');
    $this->postJson(route('webhooks.midtrans'), [
        'order_id' => 'PGD-LIVE-001',
        'status_code' => '200',
        'gross_amount' => '2490000.00',
        'signature_key' => $validMidtransSig,
        'transaction_status' => 'settlement',
        'custom_field1' => (string) $org->id,
        'custom_field2' => 'scale',
    ])->assertOk()->assertJson(['status' => 'activated']);

    expect($guard->summarize($org)['plan_code'])->toBe('scale');

    // Lemon Squeezy webhook rejects invalid signature and accepts valid HMAC-SHA256 signature
    config()->set('services.lemonsqueezy.webhook_secret', 'test-ls-secret');
    $lsBody = json_encode([
        'meta' => [
            'event_name' => 'subscription_payment_success',
            'custom_data' => [
                'org_id' => (string) $org->id,
                'plan_code' => 'starter',
            ],
        ],
        'data' => [
            'id' => '99001',
        ],
    ], JSON_THROW_ON_ERROR);

    $this->call('POST', route('webhooks.lemonsqueezy'), [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_X-Signature' => 'bad-signature',
    ], $lsBody)->assertUnauthorized();

    $validLsSig = hash_hmac('sha256', $lsBody, 'test-ls-secret');
    $this->call('POST', route('webhooks.lemonsqueezy'), [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_X-Signature' => $validLsSig,
    ], $lsBody)->assertOk()->assertJson(['status' => 'activated']);

    expect($guard->summarize($org)['plan_code'])->toBe('starter');
});
