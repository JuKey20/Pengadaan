<?php

namespace App\Http\Middleware;

use App\Domain\Billing\Services\SubscriptionGuardService;
use App\Support\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureWorkspaceWritable
{
    public function __construct(
        private readonly TenantContext $tenantContext,
        private readonly SubscriptionGuardService $subscriptionGuard,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        if ($request->isMethodSafe()) {
            return $next($request);
        }

        $organization = $this->tenantContext->organization();
        if ($organization === null) {
            return $next($request);
        }

        if ($this->subscriptionGuard->isReadOnly($organization)) {
            $message = (string) __('app.billing.read_only_blocked');

            if ($request->expectsJson() && ! $request->header('X-Inertia')) {
                return response()->json(['message' => $message], 402);
            }

            return redirect()
                ->route('billing.index')
                ->with('error', $message);
        }

        return $next($request);
    }
}
