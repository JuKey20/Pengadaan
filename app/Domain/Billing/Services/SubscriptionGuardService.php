<?php

namespace App\Domain\Billing\Services;

use App\Enums\PurchaseOrderStatus;
use App\Models\Department;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\OrgInvite;
use App\Models\Plan;
use App\Models\PurchaseOrder;
use App\Models\Subscription;
use InvalidArgumentException;

class SubscriptionGuardService
{
    public const DEFAULT_TRIAL_MAX_USERS = 35;

    public const DEFAULT_TRIAL_MAX_DEPTS = 15;

    public const DEFAULT_TRIAL_MAX_POS = 500;

    public function latestSubscription(Organization $organization): ?Subscription
    {
        return Subscription::forOrganization($organization->id)
            ->with('plan')
            ->latest('id')
            ->first();
    }

    public function hasActivePaidSubscription(Organization $organization, ?Subscription $latest = null): bool
    {
        $subscription = $latest ?? $this->latestSubscription($organization);

        if ($subscription === null || $subscription->status !== 'active') {
            return false;
        }

        return $subscription->end_at === null || $subscription->end_at->isFuture();
    }

    public function isReadOnly(Organization $organization): bool
    {
        if ($organization->is_demo) {
            return false;
        }

        $latest = $this->latestSubscription($organization);
        if ($this->hasActivePaidSubscription($organization, $latest)) {
            return false;
        }

        if ($organization->trial_end !== null) {
            return $organization->trial_end->isPast();
        }

        if ($latest !== null && in_array($latest->status, ['expired', 'past_due', 'cancelled'], true)) {
            return true;
        }

        return false;
    }

    /**
     * @throws InvalidArgumentException
     */
    public function assertWritable(Organization $organization): void
    {
        if ($this->isReadOnly($organization)) {
            throw new InvalidArgumentException((string) __('app.billing.read_only_blocked'));
        }
    }

    /**
     * @return array{
     *     plan_code: string,
     *     plan_name: string,
     *     status: 'active'|'trialing'|'expired',
     *     is_read_only: bool,
     *     trial_days_left: int,
     *     ends_at: string|null,
     *     currency: string,
     *     gateway: string,
     *     usage: array{
     *         users: int,
     *         max_users: int,
     *         departments: int,
     *         max_depts: int,
     *         monthly_pos: int,
     *         max_pos: int
     *     }
     * }
     */
    public function summarize(Organization $organization): array
    {
        $latest = $this->latestSubscription($organization);
        $hasPaid = $this->hasActivePaidSubscription($organization, $latest);
        $isReadOnly = $this->isReadOnly($organization);

        $plan = $latest?->plan;
        if ($plan === null) {
            $plan = Plan::query()->where('code', 'growth')->first();
        }

        $maxUsers = $plan !== null ? $plan->max_users : self::DEFAULT_TRIAL_MAX_USERS;
        $maxDepts = $plan !== null ? $plan->max_depts : self::DEFAULT_TRIAL_MAX_DEPTS;
        $maxPos = $plan !== null ? $plan->max_pos : self::DEFAULT_TRIAL_MAX_POS;

        $activeMembers = OrganizationMember::query()
            ->where('org_id', $organization->id)
            ->where('is_active', true)
            ->count();

        $pendingInvites = OrgInvite::forOrganization($organization->id)
            ->whereNull('accepted_at')
            ->where('expires_at', '>', now())
            ->count();

        $departmentsCount = Department::forOrganization($organization->id)
            ->where('is_active', true)
            ->count();

        $monthlyPosCount = PurchaseOrder::forOrganization($organization->id)
            ->where('status', '!=', PurchaseOrderStatus::Cancelled)
            ->whereBetween('created_at', [now()->startOfMonth(), now()->endOfMonth()])
            ->count();

        $trialDaysLeft = $organization->trial_end !== null && $organization->trial_end->isFuture()
            ? (int) ceil(now()->diffInHours($organization->trial_end) / 24)
            : 0;

        $status = $hasPaid
            ? 'active'
            : ($isReadOnly ? 'expired' : 'trialing');

        $endsAt = $hasPaid
            ? $latest?->end_at?->toIso8601String()
            : $organization->trial_end?->toIso8601String();

        return [
            'plan_code' => $plan !== null ? $plan->code : 'growth',
            'plan_name' => $plan !== null ? $plan->name : 'Growth',
            'status' => $status,
            'is_read_only' => $isReadOnly,
            'trial_days_left' => $trialDaysLeft,
            'ends_at' => $endsAt,
            'currency' => $latest !== null ? $latest->currency : $organization->currency,
            'gateway' => $latest !== null ? $latest->gateway : 'sandbox',
            'usage' => [
                'users' => $activeMembers + $pendingInvites,
                'max_users' => $maxUsers,
                'departments' => $departmentsCount,
                'max_depts' => $maxDepts,
                'monthly_pos' => $monthlyPosCount,
                'max_pos' => $maxPos,
            ],
        ];
    }

    /**
     * @throws InvalidArgumentException
     */
    public function assertCanAddUser(Organization $organization): void
    {
        $this->assertWritable($organization);

        $summary = $this->summarize($organization);
        if ($summary['usage']['users'] >= $summary['usage']['max_users']) {
            throw new InvalidArgumentException(
                (string) __('app.billing.quota_users_reached', [
                    'limit' => $summary['usage']['max_users'],
                    'plan' => $summary['plan_name'],
                ])
            );
        }
    }

    /**
     * @throws InvalidArgumentException
     */
    public function assertCanAddDepartment(Organization $organization): void
    {
        $this->assertWritable($organization);

        $summary = $this->summarize($organization);
        if ($summary['usage']['departments'] >= $summary['usage']['max_depts']) {
            throw new InvalidArgumentException(
                (string) __('app.billing.quota_depts_reached', [
                    'limit' => $summary['usage']['max_depts'],
                    'plan' => $summary['plan_name'],
                ])
            );
        }
    }

    /**
     * @throws InvalidArgumentException
     */
    public function assertCanIssuePurchaseOrder(Organization $organization): void
    {
        $this->assertWritable($organization);

        $summary = $this->summarize($organization);
        if ($summary['usage']['monthly_pos'] >= $summary['usage']['max_pos']) {
            throw new InvalidArgumentException(
                (string) __('app.billing.quota_pos_reached', [
                    'limit' => $summary['usage']['max_pos'],
                    'plan' => $summary['plan_name'],
                ])
            );
        }
    }
}
