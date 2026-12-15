<?php

namespace App\Http\Middleware;

use App\Domain\Billing\Services\SubscriptionGuardService;
use App\Enums\PurchaseRequestStatus;
use App\Models\ApprovalStep;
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
                ->with('organization:id,ulid,name,currency')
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
                        'default_currency' => $org->currency,
                        'role' => $member->role->value,
                    ];
                }
            }

            usort($availableOrganizations, static fn (array $a, array $b): int => strcmp($a['name'], $b['name']));
        }

        $pendingApprovalsCount = 0;
        if ($user !== null && $organization !== null) {
            $pendingApprovalsCount = ApprovalStep::forOrganization($organization->id)
                ->where('aprv_uid', $user->id)
                ->where('status', 'pending')
                ->whereHas('purchaseRequest', static fn ($q) => $q->where('status', PurchaseRequestStatus::PendingApproval))
                ->whereNotExists(static function ($sub): void {
                    $sub->selectRaw('1')
                        ->from('pr_aprvs as prev_step')
                        ->whereColumn('prev_step.pr_id', 'pr_aprvs.pr_id')
                        ->where('prev_step.status', 'pending')
                        ->whereColumn('prev_step.step_no', '<', 'pr_aprvs.step_no');
                })
                ->count();
        }

        $billingSummary = null;
        if ($organization !== null) {
            /** @var SubscriptionGuardService $subscriptionGuard */
            $subscriptionGuard = app(SubscriptionGuardService::class);
            $billingSummary = $subscriptionGuard->summarize($organization);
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
                'logo_path' => $organization->logo_path,
                'default_currency' => $organization->currency,
                'default_locale' => $organization->locale,
                'tax_label' => $organization->tax_lbl,
                'default_tax_rate' => (float) $organization->tax_pct,
                'budget_enforcement_mode' => $organization->budget_mode,
                'invoice_tolerance_percent' => (float) $organization->tol_pct,
                'is_demo' => $organization->is_demo,
                'is_read_only' => $billingSummary['is_read_only'],
                'plan_code' => $billingSummary['plan_code'],
                'plan_name' => $billingSummary['plan_name'],
                'subscription_status' => $billingSummary['status'],
                'trial_ends_at' => $organization->trial_end?->toIso8601String(),
                'trial_days_left' => $billingSummary['trial_days_left'],
                'role' => $membership?->role->value,
                'pending_approvals_count' => $pendingApprovalsCount,
                'permissions' => [
                    'can_manage_master_data' => $membership?->role->canManageMasterData() ?? false,
                    'can_manage_approval_rules' => $membership?->role->canManageApprovalRules() ?? false,
                    'can_manage_organization' => $membership?->role->canManageOrganization() ?? false,
                    'can_manage_billing' => $membership?->role->canManageBilling() ?? false,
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
