<?php

namespace App\Http\Middleware;

use App\Models\OrganizationMember;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        /** @var TenantContext $tenantContext */
        $tenantContext = app(TenantContext::class);
        $user = $request->user();
        $organization = $tenantContext->organization();
        $membership = $tenantContext->membership();

        $availableOrganizations = [];
        if ($user !== null) {
            $memberships = $user->memberships()
                ->with('organization:id,ulid,name,default_currency')
                ->where('is_active', true)
                ->get();

            foreach ($memberships as $member) {
                /** @var OrganizationMember $member */
                $org = $member->organization;
                if ($org !== null) {
                    $availableOrganizations[] = [
                        'id' => $org->id,
                        'ulid' => $org->ulid,
                        'name' => $org->name,
                        'default_currency' => $org->default_currency,
                        'role' => $member->role->value,
                    ];
                }
            }

            usort($availableOrganizations, static fn (array $a, array $b): int => strcmp($a['name'], $b['name']));
        }

        return [
            ...parent::share($request),
            'name' => config('app.name', 'Pengadaan'),
            'locale' => app()->getLocale(),
            'translations' => trans('app'),
            'auth' => [
                'user' => $user,
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'tenant' => $organization ? [
                'id' => $organization->id,
                'ulid' => $organization->ulid,
                'name' => $organization->name,
                'slug' => $organization->slug,
                'default_currency' => $organization->default_currency,
                'default_locale' => $organization->default_locale,
                'tax_label' => $organization->tax_label,
                'default_tax_rate' => (float) $organization->default_tax_rate,
                'budget_enforcement_mode' => $organization->budget_enforcement_mode,
                'is_demo' => $organization->is_demo,
                'trial_ends_at' => $organization->trial_ends_at?->toIso8601String(),
                'trial_days_left' => $organization->trial_ends_at && $organization->trial_ends_at->isFuture()
                    ? (int) ceil(now()->diffInHours($organization->trial_ends_at) / 24)
                    : 0,
                'role' => $membership?->role->value,
                'permissions' => [
                    'can_manage_master_data' => $membership?->role->canManageMasterData() ?? false,
                    'can_manage_approval_rules' => $membership?->role->canManageApprovalRules() ?? false,
                    'can_approve' => $membership?->role->canApprove() ?? false,
                    'can_manage_finance' => $membership?->role->canManageFinance() ?? false,
                ],
            ] : null,
            'organizations' => $availableOrganizations,
            'flash' => [
                'success' => $request->session()->get('success'),
                'error' => $request->session()->get('error'),
            ],
        ];
    }
}
