<?php

namespace App\Models;

use App\Enums\OrganizationRole;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property int|null $current_organization_id
 * @property string $locale
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'password', 'current_organization_id', 'locale'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Organization, $this>
     */
    public function currentOrganization(): BelongsTo
    {
        return $this->belongsTo(Organization::class, 'current_organization_id');
    }

    /**
     * @return HasMany<OrganizationMember, $this>
     */
    public function memberships(): HasMany
    {
        return $this->hasMany(OrganizationMember::class);
    }

    /**
     * @return BelongsToMany<Organization, $this>
     */
    public function organizations(): BelongsToMany
    {
        return $this->belongsToMany(Organization::class, 'organization_members')
            ->withPivot(['department_id', 'role', 'whatsapp_number', 'is_active'])
            ->withTimestamps();
    }

    /**
     * @return BelongsToMany<Department, $this>
     */
    public function managedDepartments(): BelongsToMany
    {
        return $this->belongsToMany(Department::class, 'department_managers')
            ->withPivot(['organization_id'])
            ->withTimestamps();
    }

    public function membershipFor(Organization|int $organization): ?OrganizationMember
    {
        $organizationId = $organization instanceof Organization
            ? $organization->id
            : $organization;

        return $this->memberships()
            ->where('organization_id', $organizationId)
            ->where('is_active', true)
            ->first();
    }

    public function roleIn(Organization|int $organization): ?OrganizationRole
    {
        return $this->membershipFor($organization)?->role;
    }

    /**
     * Resolve department IDs visible to this user in an organization (null = company-wide).
     *
     * @return list<int>|null
     */
    public function accessibleDepartmentIds(Organization|int $organization): ?array
    {
        $organizationId = $organization instanceof Organization
            ? $organization->id
            : $organization;

        $membership = $this->membershipFor($organizationId);

        if (! $membership) {
            return [];
        }

        if ($membership->role->hasCompanyWideVisibility()) {
            return null;
        }

        if ($membership->role === OrganizationRole::Approver) {
            $primaryManaged = Department::forOrganization($organizationId)
                ->where('manager_user_id', $this->id)
                ->pluck('id')
                ->all();

            $pivotManaged = $this->managedDepartments()
                ->withoutGlobalScope('organization')
                ->wherePivot('organization_id', $organizationId)
                ->pluck('departments.id')
                ->all();

            $ids = array_values(array_unique(array_filter([
                ...$primaryManaged,
                ...$pivotManaged,
                $membership->department_id,
            ])));

            return array_map(static fn (mixed $id): int => (int) $id, $ids);
        }

        return $membership->department_id ? [(int) $membership->department_id] : [];
    }
}
