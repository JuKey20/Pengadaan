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
        ?int $organizationId = null,
        ?string $ipAddress = null,
    ): AuditLog {
        /** @var TenantContext $tenant */
        $tenant = app(TenantContext::class);

        $orgId = $organizationId
            ?? (is_numeric($auditable->getAttribute('organization_id')) ? (int) $auditable->getAttribute('organization_id') : null)
            ?? $tenant->id();

        return AuditLog::withoutTenantScope()->create([
            'organization_id' => $orgId,
            'actor_user_id' => $actor?->id,
            'actor_label' => $actorLabel ?? ($actor !== null ? $actor->name : 'System'),
            'event' => $event,
            'auditable_type' => $auditable::class,
            'auditable_id' => $auditable->getKey(),
            'old_values_json' => $oldValues,
            'new_values_json' => $newValues,
            'ip_address' => $ipAddress ?? request()->ip(),
        ]);
    }
}
