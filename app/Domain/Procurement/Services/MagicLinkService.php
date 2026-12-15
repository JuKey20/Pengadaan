<?php

namespace App\Domain\Procurement\Services;

use App\Models\ApprovalStep;
use App\Models\MagicActionToken;
use App\Models\Organization;
use App\Models\PurchaseRequest;

class MagicLinkService
{
    public const string ACTION_APPROVE_PR = 'approve_pr';

    public const int TTL_HOURS = 72;

    public function issueForApprovalStep(ApprovalStep $step, Organization $organization): string
    {
        MagicActionToken::forOrganization($organization->id)
            ->where('act_type', self::ACTION_APPROVE_PR)
            ->where('tgt_type', ApprovalStep::class)
            ->where('tgt_id', $step->id)
            ->whereNull('used_at')
            ->update(['used_at' => now()]);

        $plainToken = bin2hex(random_bytes(32));

        MagicActionToken::withoutTenantScope()->create([
            'org_id' => $organization->id,
            'token_hash' => hash('sha256', $plainToken),
            'act_type' => self::ACTION_APPROVE_PR,
            'tgt_type' => ApprovalStep::class,
            'tgt_id' => $step->id,
            'actor_id' => (string) $step->aprv_uid,
            'expires_at' => now()->addHours(self::TTL_HOURS),
        ]);

        return $plainToken;
    }

    public function resolveApprovalToken(string $plainToken): ?MagicActionToken
    {
        if (trim($plainToken) === '') {
            return null;
        }

        return MagicActionToken::withoutTenantScope()
            ->where('act_type', self::ACTION_APPROVE_PR)
            ->where('token_hash', hash('sha256', $plainToken))
            ->first();
    }

    public function invalidateForPurchaseRequest(PurchaseRequest $purchaseRequest): void
    {
        $stepIds = ApprovalStep::forOrganization($purchaseRequest->org_id)
            ->where('pr_id', $purchaseRequest->id)
            ->pluck('id')
            ->all();

        if ($stepIds === []) {
            return;
        }

        MagicActionToken::forOrganization($purchaseRequest->org_id)
            ->where('act_type', self::ACTION_APPROVE_PR)
            ->where('tgt_type', ApprovalStep::class)
            ->whereIn('tgt_id', $stepIds)
            ->whereNull('used_at')
            ->update(['used_at' => now()]);
    }
}
