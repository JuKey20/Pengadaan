<?php

namespace App\Domain\Billing\Services;

use App\Models\Organization;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use App\Support\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use InvalidArgumentException;

class BillingGatewayService
{
    /**
     * @return array{mode: 'sandbox'|'redirect', checkout_url: string|null, subscription: Subscription}
     *
     * @throws InvalidArgumentException
     */
    public function initiateCheckout(
        Organization $organization,
        Plan $plan,
        string $gateway,
        string $currency,
        User $actor,
    ): array {
        if ($gateway === 'midtrans') {
            $serverKey = config('services.midtrans.server_key');
            if (is_string($serverKey) && $serverKey !== '') {
                return $this->initiateMidtransSnap($organization, $plan, $serverKey, $actor);
            }
        }

        if ($gateway === 'lemonsqueezy') {
            $apiKey = config('services.lemonsqueezy.api_key');
            $storeId = config('services.lemonsqueezy.store_id');
            $variantId = config("services.lemonsqueezy.variant_{$plan->code}");

            if (
                is_string($apiKey) && $apiKey !== ''
                && is_string($storeId) && $storeId !== ''
                && is_string($variantId) && $variantId !== ''
            ) {
                return $this->initiateLemonSqueezyCheckout($organization, $plan, $apiKey, $storeId, $variantId, $actor);
            }
        }

        // Sandbox / local development fallback activates immediately so upgrade flow can be tested without live keys.
        $subscription = $this->activateSubscription(
            organization: $organization,
            plan: $plan,
            gateway: $gateway === 'sandbox' ? 'sandbox' : "{$gateway}_sandbox",
            currency: $currency,
            gatewaySubId: 'SBX-'.strtoupper(Str::random(10)),
            actor: $actor,
        );

        return [
            'mode' => 'sandbox',
            'checkout_url' => null,
            'subscription' => $subscription,
        ];
    }

    public function activateSubscription(
        Organization $organization,
        Plan $plan,
        string $gateway,
        string $currency,
        ?string $gatewaySubId,
        ?User $actor = null,
    ): Subscription {
        return DB::transaction(function () use ($organization, $plan, $gateway, $currency, $gatewaySubId, $actor): Subscription {
            $existing = $gatewaySubId !== null
                ? Subscription::forOrganization($organization->id)
                    ->where('gw_sub_id', $gatewaySubId)
                    ->first()
                : null;

            $startsAt = now();
            $endsAt = now()->addDays(30);

            if ($existing !== null) {
                $existing->update([
                    'plan_id' => $plan->id,
                    'gateway' => $gateway,
                    'currency' => $currency,
                    'status' => 'active',
                    'start_at' => $startsAt,
                    'end_at' => $endsAt,
                    'cancel_at' => null,
                ]);
                $subscription = $existing;
            } else {
                $subscription = Subscription::withoutTenantScope()->create([
                    'org_id' => $organization->id,
                    'plan_id' => $plan->id,
                    'gateway' => $gateway,
                    'gw_sub_id' => $gatewaySubId,
                    'currency' => $currency,
                    'status' => 'active',
                    'trial_end' => $organization->trial_end,
                    'start_at' => $startsAt,
                    'end_at' => $endsAt,
                ]);
            }

            AuditLogger::record(
                event: 'subscription.activated',
                auditable: $subscription,
                actor: $actor,
                actorLabel: $actor === null ? "Billing Webhook ({$gateway})" : null,
                newValues: [
                    'plan' => $plan->code,
                    'gateway' => $gateway,
                    'currency' => $currency,
                    'gw_sub_id' => $gatewaySubId,
                    'end_at' => $endsAt->toDateString(),
                ],
                orgId: $organization->id,
            );

            return $subscription;
        });
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    public function verifyMidtransSignature(array $payload): bool
    {
        $serverKey = config('services.midtrans.server_key');
        if (! is_string($serverKey) || $serverKey === '') {
            return false;
        }

        $orderId = is_string($payload['order_id'] ?? null) ? $payload['order_id'] : '';
        $statusCode = is_string($payload['status_code'] ?? null) || is_int($payload['status_code'] ?? null)
            ? (string) $payload['status_code']
            : '';
        $grossAmount = is_string($payload['gross_amount'] ?? null) || is_numeric($payload['gross_amount'] ?? null)
            ? (string) $payload['gross_amount']
            : '';
        $signatureKey = is_string($payload['signature_key'] ?? null) ? $payload['signature_key'] : '';

        if ($orderId === '' || $statusCode === '' || $grossAmount === '' || $signatureKey === '') {
            return false;
        }

        $expected = hash('sha512', $orderId.$statusCode.$grossAmount.$serverKey);

        return hash_equals($expected, $signatureKey);
    }

    public function verifyLemonSqueezySignature(string $rawPayload, string $signatureHeader): bool
    {
        $secret = config('services.lemonsqueezy.webhook_secret');
        if (! is_string($secret) || $secret === '' || $signatureHeader === '') {
            return false;
        }

        $expected = hash_hmac('sha256', $rawPayload, $secret);

        return hash_equals($expected, $signatureHeader);
    }

    /**
     * @return array{mode: 'redirect', checkout_url: string, subscription: Subscription}
     *
     * @throws InvalidArgumentException
     */
    private function initiateMidtransSnap(
        Organization $organization,
        Plan $plan,
        string $serverKey,
        User $actor,
    ): array {
        $isProduction = (bool) config('services.midtrans.is_production', false);
        $endpoint = $isProduction
            ? 'https://app.midtrans.com/snap/v1/transactions'
            : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

        $orderId = sprintf('PGD-%d-%s-%s', $organization->id, strtoupper($plan->code), strtoupper(Str::random(6)));
        $grossAmount = (int) round((float) $plan->price_idr);

        $response = Http::withBasicAuth($serverKey, '')
            ->acceptJson()
            ->timeout(15)
            ->post($endpoint, [
                'transaction_details' => [
                    'order_id' => $orderId,
                    'gross_amount' => $grossAmount,
                ],
                'item_details' => [
                    [
                        'id' => $plan->code,
                        'price' => $grossAmount,
                        'quantity' => 1,
                        'name' => "Pengadaan {$plan->name} (Monthly)",
                    ],
                ],
                'customer_details' => [
                    'first_name' => $actor->name,
                    'email' => $actor->email,
                ],
                'custom_field1' => (string) $organization->id,
                'custom_field2' => $plan->code,
            ]);

        if (! $response->successful()) {
            throw new InvalidArgumentException('Failed to initialize Midtrans checkout session.');
        }

        $redirectUrl = $response->json('redirect_url');
        if (! is_string($redirectUrl) || $redirectUrl === '') {
            throw new InvalidArgumentException('Midtrans did not return a checkout URL.');
        }

        $subscription = Subscription::withoutTenantScope()->create([
            'org_id' => $organization->id,
            'plan_id' => $plan->id,
            'gateway' => 'midtrans',
            'gw_sub_id' => $orderId,
            'currency' => 'IDR',
            'status' => 'pending',
            'trial_end' => $organization->trial_end,
        ]);

        return [
            'mode' => 'redirect',
            'checkout_url' => $redirectUrl,
            'subscription' => $subscription,
        ];
    }

    /**
     * @return array{mode: 'redirect', checkout_url: string, subscription: Subscription}
     *
     * @throws InvalidArgumentException
     */
    private function initiateLemonSqueezyCheckout(
        Organization $organization,
        Plan $plan,
        string $apiKey,
        string $storeId,
        string $variantId,
        User $actor,
    ): array {
        $checkoutRef = sprintf('LS-%d-%s-%s', $organization->id, strtoupper($plan->code), strtoupper(Str::random(6)));

        $response = Http::withToken($apiKey)
            ->withHeaders([
                'Accept' => 'application/vnd.api+json',
                'Content-Type' => 'application/vnd.api+json',
            ])
            ->timeout(15)
            ->post('https://api.lemonsqueezy.com/v1/checkouts', [
                'data' => [
                    'type' => 'checkouts',
                    'attributes' => [
                        'checkout_data' => [
                            'email' => $actor->email,
                            'name' => $actor->name,
                            'custom' => [
                                'org_id' => (string) $organization->id,
                                'plan_code' => $plan->code,
                                'checkout_ref' => $checkoutRef,
                            ],
                        ],
                        'product_options' => [
                            'redirect_url' => route('billing.index'),
                        ],
                    ],
                    'relationships' => [
                        'store' => ['data' => ['type' => 'stores', 'id' => $storeId]],
                        'variant' => ['data' => ['type' => 'variants', 'id' => $variantId]],
                    ],
                ],
            ]);

        if (! $response->successful()) {
            throw new InvalidArgumentException('Failed to initialize Lemon Squeezy checkout session.');
        }

        $checkoutUrl = $response->json('data.attributes.url');
        if (! is_string($checkoutUrl) || $checkoutUrl === '') {
            throw new InvalidArgumentException('Lemon Squeezy did not return a checkout URL.');
        }

        $subscription = Subscription::withoutTenantScope()->create([
            'org_id' => $organization->id,
            'plan_id' => $plan->id,
            'gateway' => 'lemonsqueezy',
            'gw_sub_id' => $checkoutRef,
            'currency' => 'USD',
            'status' => 'pending',
            'trial_end' => $organization->trial_end,
        ]);

        return [
            'mode' => 'redirect',
            'checkout_url' => $checkoutUrl,
            'subscription' => $subscription,
        ];
    }
}
