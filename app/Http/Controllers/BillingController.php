<?php

namespace App\Http\Controllers;

use App\Domain\Billing\Services\BillingGatewayService;
use App\Domain\Billing\Services\SubscriptionGuardService;
use App\Http\Requests\CheckoutBillingRequest;
use App\Models\Plan;
use App\Models\Subscription;
use App\Support\TenantContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class BillingController extends Controller
{
    public function __construct(
        private readonly SubscriptionGuardService $subscriptionGuard,
        private readonly BillingGatewayService $billingGateway,
    ) {}

    public function index(Request $request, TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organization();
        $role = $tenantContext->role();
        abort_if($organization === null || $role === null || ! $role->canManageOrganization(), 403);

        $summary = $this->subscriptionGuard->summarize($organization);

        $plans = array_values(
            Plan::query()
                ->where('is_active', true)
                ->orderBy('price_idr')
                ->get()
                ->map(static fn (Plan $plan): array => [
                    'code' => $plan->code,
                    'name' => $plan->name,
                    'max_users' => $plan->max_users,
                    'max_depts' => $plan->max_depts,
                    'max_pos' => $plan->max_pos,
                    'price_idr' => (float) $plan->price_idr,
                    'price_usd' => (float) $plan->price_usd,
                ])
                ->all()
        );

        $history = array_values(
            Subscription::forOrganization($organization->id)
                ->with('plan:id,code,name')
                ->latest('id')
                ->limit(15)
                ->get()
                ->map(static fn (Subscription $sub): array => [
                    'id' => $sub->id,
                    'plan_name' => $sub->plan !== null ? $sub->plan->name : '-',
                    'gateway' => $sub->gateway,
                    'gw_sub_id' => $sub->gw_sub_id,
                    'currency' => $sub->currency,
                    'status' => $sub->status,
                    'start_at' => $sub->start_at?->toDateString(),
                    'end_at' => $sub->end_at?->toDateString(),
                ])
                ->all()
        );

        $midtransKey = config('services.midtrans.server_key');
        $lemonKey = config('services.lemonsqueezy.api_key');

        return Inertia::render('billing/index', [
            'summary' => $summary,
            'plans' => $plans,
            'history' => $history,
            'canManageBilling' => $role->canManageBilling(),
            'gateways' => [
                'midtrans_live' => is_string($midtransKey) && $midtransKey !== '',
                'lemonsqueezy_live' => is_string($lemonKey) && $lemonKey !== '',
            ],
        ]);
    }

    public function checkout(
        CheckoutBillingRequest $request,
        TenantContext $tenantContext,
    ): SymfonyResponse|RedirectResponse {
        $user = $request->user();
        $organization = $tenantContext->organization();
        abort_if($user === null || $organization === null, 403);

        $planCode = $request->string('plan_code')->value();
        $gateway = $request->string('gateway')->value();
        $currency = $request->string('currency')->value();

        /** @var Plan|null $plan */
        $plan = Plan::query()
            ->where('code', $planCode)
            ->where('is_active', true)
            ->first();

        if ($plan === null) {
            return back()->with('error', __('app.billing.plan_not_found'));
        }

        try {
            $result = $this->billingGateway->initiateCheckout(
                organization: $organization,
                plan: $plan,
                gateway: $gateway,
                currency: $currency,
                actor: $user,
            );
        } catch (InvalidArgumentException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        if ($result['mode'] === 'redirect' && $result['checkout_url'] !== null) {
            return Inertia::location($result['checkout_url']);
        }

        return redirect()
            ->route('billing.index')
            ->with('success', __('app.billing.activated_success', ['plan' => $plan->name]));
    }
}
