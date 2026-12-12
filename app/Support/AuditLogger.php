<?php

namespace App\Support;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

class AuditLogger
{
    /**
     * @param  array<string, mixed>|null  $oldValues
     * @param  array<string, mixed>|null  $newValues
     */
    public static function record(
        string $event,
        Model $auditable,
        ?User $actor = null,
        ?string $actorLabel = null,
        ?array $oldValues = null,
        ?array $newValues = null,
        ?int $orgId = null,
        ?string $ipAddress = null,
    ): AuditLog {
        /** @var TenantContext $tenant */
        $tenant = app(TenantContext::class);

        $resolvedOrgId = $orgId
            ?? (is_numeric($auditable->getAttribute('org_id')) ? (int) $auditable->getAttribute('org_id') : null)
            ?? $tenant->id();

        return AuditLog::withoutTenantScope()->create([
            'org_id' => $resolvedOrgId,
            'actor_uid' => $actor?->id,
            'actor_lbl' => $actorLabel ?? ($actor !== null ? $actor->name : 'System'),
            'event' => $event,
            'aud_type' => $auditable::class,
            'aud_id' => $auditable->getKey(),
            'old_json' => $oldValues,
            'new_json' => $newValues,
            'ip_addr' => $ipAddress ?? request()->ip(),
        ]);
    }
}
