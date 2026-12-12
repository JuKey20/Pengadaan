<?php

namespace App\Models\Concerns;

use App\Models\Organization;
use App\Support\TenantContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

trait BelongsToOrganization
{
    public static function bootBelongsToOrganization(): void
    {
        static::addGlobalScope('organization', function (Builder $builder): void {
            /** @var TenantContext $tenant */
            $tenant = app(TenantContext::class);

            if ($tenant->hasOrganization()) {
                $builder->where(
                    $builder->getModel()->qualifyColumn('org_id'),
                    $tenant->id()
                );
            }
        });

        static::creating(function (Model $model): void {
            if ($model->getAttribute('org_id') !== null) {
                return;
            }

            /** @var TenantContext $tenant */
            $tenant = app(TenantContext::class);

            if ($tenant->hasOrganization()) {
                $model->setAttribute('org_id', $tenant->id());
            }
        });
    }

    /**
     * @return BelongsTo<Organization, $this>
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class, 'org_id');
    }

    /**
     * @param  Builder<static>  $query
     * @return Builder<static>
     */
    public function scopeForOrganization(Builder $query, Organization|int $organization): Builder
    {
        $orgId = $organization instanceof Organization
            ? $organization->id
            : $organization;

        return $query
            ->withoutGlobalScope('organization')
            ->where($this->qualifyColumn('org_id'), $orgId);
    }

    /**
     * @param  Builder<static>  $query
     * @return Builder<static>
     */
    public function scopeWithoutTenantScope(Builder $query): Builder
    {
        return $query->withoutGlobalScope('organization');
    }
}
