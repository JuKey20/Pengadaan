<?php

namespace App\Http\Controllers;

use App\Domain\Billing\Services\BillingGatewayService;
use App\Models\Organization;
use App\Models\Plan;
use App\Models\Subscription;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BillingWebhookController extends Controller
{
    public function __construct(
        private readonly BillingGatewayService $billingGateway,
    ) {}

    public function midtrans(Request $request): JsonResponse
    {
        /** @var array<string, mixed> $payload */
        $payload = $request->all();

        if (! $this->billingGateway->verifyMidtransSignature($payload)) {
            return response()->json(['message' => 'Invalid signature.'], 401);
        }

        $transactionStatus = is_string($payload['transaction_status'] ?? null)
            ? $payload['transaction_status']
            : '';

        if (! in_array($transactionStatus, ['settlement', 'capture'], true)) {
            return response()->json(['status' => 'ignored']);
        }

        $orderId = is_string($payload['order_id'] ?? null) ? $payload['order_id'] : null;
        $orgId = is_numeric($payload['custom_field1'] ?? null) ? (int) $payload['custom_field1'] : null;
        $planCode = is_string($payload['custom_field2'] ?? null) ? $payload['custom_field2'] : null;

        if ($orderId !== null && ($orgId === null || $planCode === null)) {
            $pendingSub = Subscription::withoutTenantScope()
                ->with('plan')
                ->where('gw_sub_id', $orderId)
                ->first();

            if ($pendingSub !== null) {
                $orgId = $pendingSub->org_id;
                $planCode = $pendingSub->plan !== null ? $pendingSub->plan->code : $planCode;
            }
        }

        if ($orgId === null || $planCode === null) {
            return response()->json(['message' => 'Missing subscription metadata.'], 422);
        }

        $organization = Organization::query()->find($orgId);
        $plan = Plan::query()->where('code', $planCode)->first();

        if ($organization === null || $plan === null) {
            return response()->json(['message' => 'Organization or plan not found.'], 404);
        }

        $this->billingGateway->activateSubscription(
            organization: $organization,
            plan: $plan,
            gateway: 'midtrans',
            currency: 'IDR',
            gatewaySubId: $orderId,
        );

        return response()->json(['status' => 'activated']);
    }

    public function lemonSqueezy(Request $request): JsonResponse
    {
        $rawBody = $request->getContent();
        $signature = (string) $request->header('X-Signature', '');

        if (! $this->billingGateway->verifyLemonSqueezySignature($rawBody, $signature)) {
            return response()->json(['message' => 'Invalid signature.'], 401);
        }

        /** @var array<string, mixed> $payload */
        $payload = $request->json()->all();
        $meta = is_array($payload['meta'] ?? null) ? $payload['meta'] : [];
        $eventName = is_string($meta['event_name'] ?? null) ? $meta['event_name'] : '';

        if (! in_array($eventName, ['subscription_created', 'subscription_payment_success', 'order_created'], true)) {
            return response()->json(['status' => 'ignored']);
        }

        $custom = is_array($meta['custom_data'] ?? null) ? $meta['custom_data'] : [];
        $orgId = is_numeric($custom['org_id'] ?? null) ? (int) $custom['org_id'] : null;
        $planCode = is_string($custom['plan_code'] ?? null) ? $custom['plan_code'] : null;
        $data = is_array($payload['data'] ?? null) ? $payload['data'] : [];
        $gatewaySubId = is_string($data['id'] ?? null) || is_int($data['id'] ?? null)
            ? 'LS-'.(string) $data['id']
            : (is_string($custom['checkout_ref'] ?? null) ? $custom['checkout_ref'] : null);

        if ($orgId === null || $planCode === null) {
            return response()->json(['message' => 'Missing custom data.'], 422);
        }

        $organization = Organization::query()->find($orgId);
        $plan = Plan::query()->where('code', $planCode)->first();

        if ($organization === null || $plan === null) {
            return response()->json(['message' => 'Organization or plan not found.'], 404);
        }

        $this->billingGateway->activateSubscription(
            organization: $organization,
            plan: $plan,
            gateway: 'lemonsqueezy',
            currency: 'USD',
            gatewaySubId: $gatewaySubId,
        );

        return response()->json(['status' => 'activated']);
    }
}
