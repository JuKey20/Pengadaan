<?php

namespace App\Domain\Procurement\Services;

use App\Enums\OrganizationRole;
use App\Models\ApprovalRule;
use App\Models\ApprovalRuleStep;
use App\Models\Department;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\User;

class ApprovalEngineService
{
    /**
     * Resolve ordered approver user IDs for a purchase request.
     *
     * Rules:
     * 1. Department-specific rules take priority over company-wide rules (dept_id IS NULL).
     * 2. Self-approval steps (approver === requester) are skipped automatically.
     * 3. If no rule matches or every step is skipped, fallback to another active Owner/Admin.
     * 4. Only return an empty list (auto-approve) when the requester is the sole active Owner/Admin.
     *
     * @return list<int>
     */
    public function resolveApproverIds(
        Organization $organization,
        Department $department,
        float $totalAmount,
        User $requester,
    ): array {
        $matchingRule = ApprovalRule::forOrganization($organization->id)
            ->with('steps')
            ->where('is_active', true)
            ->where(static function ($query) use ($department): void {
                $query->where('dept_id', $department->id)
                    ->orWhereNull('dept_id');
            })
            ->where('min_amt', '<=', $totalAmount)
            ->where(static function ($query) use ($totalAmount): void {
                $query->whereNull('max_amt')
                    ->orWhere('max_amt', '>=', $totalAmount);
            })
            ->orderByRaw('CASE WHEN dept_id IS NULL THEN 1 ELSE 0 END ASC')
            ->orderBy('priority')
            ->orderBy('id')
            ->first();

        $activeMembers = OrganizationMember::query()
            ->where('org_id', $organization->id)
            ->where('is_active', true)
            ->orderBy('id')
            ->get(['user_id', 'role']);

        /** @var array<int, OrganizationRole> $activeRoleByUser */
        $activeRoleByUser = [];
        foreach ($activeMembers as $member) {
            $activeRoleByUser[$member->user_id] = $member->role;
        }

        /** @var list<int> $resolved */
        $resolved = [];

        if ($matchingRule !== null) {
            foreach ($matchingRule->steps as $ruleStep) {
                $candidateId = $this->resolveStepCandidate(
                    $ruleStep,
                    $organization,
                    $department,
                    $requester,
                    $activeRoleByUser,
                );

                if (
                    $candidateId !== null
                    && $candidateId !== $requester->id
                    && ! in_array($candidateId, $resolved, true)
                ) {
                    $resolved[] = $candidateId;
                }
            }
        }

        if ($resolved !== []) {
            return $resolved;
        }

        $fallbackId = $this->findFallbackApproverId($activeRoleByUser, $requester->id);

        return $fallbackId !== null ? [$fallbackId] : [];
    }

    /**
     * @param  array<int, OrganizationRole>  $activeRoleByUser
     */
    private function resolveStepCandidate(
        ApprovalRuleStep $step,
        Organization $organization,
        Department $department,
        User $requester,
        array $activeRoleByUser,
    ): ?int {
        return match ($step->aprv_type) {
            'department_manager' => $this->resolveDepartmentManager(
                $organization,
                $department,
                $requester,
                $activeRoleByUser,
            ),
            'role_finance' => $this->findFirstByRole(
                $activeRoleByUser,
                OrganizationRole::Finance,
                $requester->id,
            ),
            'role_owner' => $this->findFirstByRole(
                $activeRoleByUser,
                OrganizationRole::Owner,
                $requester->id,
            ),
            'specific_user' => ($step->aprv_uid !== null && isset($activeRoleByUser[$step->aprv_uid]))
                ? $step->aprv_uid
                : null,
            default => null,
        };
    }

    /**
     * @param  array<int, OrganizationRole>  $activeRoleByUser
     */
    private function resolveDepartmentManager(
        Organization $organization,
        Department $department,
        User $requester,
        array $activeRoleByUser,
    ): ?int {
        if (
            $department->mgr_id !== null
            && isset($activeRoleByUser[$department->mgr_id])
            && $department->mgr_id !== $requester->id
        ) {
            return $department->mgr_id;
        }

        $pivotManagerIds = $department->managers()
            ->wherePivot('org_id', $organization->id)
            ->pluck('users.id')
            ->all();

        foreach ($pivotManagerIds as $managerId) {
            $id = (int) $managerId;
            if (isset($activeRoleByUser[$id]) && $id !== $requester->id) {
                return $id;
            }
        }

        return null;
    }

    /**
     * @param  array<int, OrganizationRole>  $activeRoleByUser
     */
    private function findFirstByRole(
        array $activeRoleByUser,
        OrganizationRole $targetRole,
        int $excludeUserId,
    ): ?int {
        foreach ($activeRoleByUser as $userId => $role) {
            if ($role === $targetRole && $userId !== $excludeUserId) {
                return $userId;
            }
        }

        return null;
    }

    /**
     * @param  array<int, OrganizationRole>  $activeRoleByUser
     */
    private function findFallbackApproverId(array $activeRoleByUser, int $requesterId): ?int
    {
        $ownerFallback = $this->findFirstByRole($activeRoleByUser, OrganizationRole::Owner, $requesterId);
        if ($ownerFallback !== null) {
            return $ownerFallback;
        }

        return $this->findFirstByRole($activeRoleByUser, OrganizationRole::Admin, $requesterId);
    }
}
