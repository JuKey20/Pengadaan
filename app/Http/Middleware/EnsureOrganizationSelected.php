<?php

namespace App\Http\Middleware;

use App\Support\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureOrganizationSelected
{
    public function __construct(
        private readonly TenantContext $tenantContext,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            return $next($request);
        }

        $membership = null;

        if ($user->current_organization_id) {
            $membership = $user->memberships()
                ->with('organization')
                ->where('organization_id', $user->current_organization_id)
                ->where('is_active', true)
                ->first();
        }

        if (! $membership) {
            $membership = $user->memberships()
                ->with('organization')
                ->where('is_active', true)
                ->orderBy('id')
                ->first();

            if ($membership) {
                $user->forceFill([
                    'current_organization_id' => $membership->organization_id,
                ])->saveQuietly();
            }
        }

        if (! $membership || ! $membership->organization) {
            $this->tenantContext->clear();

            if (! $request->routeIs('onboarding.organization.*') && ! $request->routeIs('logout')) {
                return redirect()->route('onboarding.organization.create');
            }

            return $next($request);
        }

        $this->tenantContext->set($membership->organization, $membership);

        return $next($request);
    }
}
