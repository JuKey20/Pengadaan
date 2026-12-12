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
 * @property int|null $curr_org_id
 * @property string $locale
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'password', 'curr_org_id', 'locale'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'curr_org_id' => null,
        'locale' => 'id',
    ];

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
        return $this->belongsTo(Organization::class, 'curr_org_id');
    }

    /**
     * @return HasMany<OrganizationMember, $this>
     */
    public function memberships(): HasMany
    {
        return $this->hasMany(OrganizationMember::class, 'user_id');
    }

    /**
     * @return BelongsToMany<Organization, $this>
     */
    public function organizations(): BelongsToMany
    {
        return $this->belongsToMany(Organization::class, 'org_users', 'user_id', 'org_id')
            ->withPivot(['dept_id', 'role', 'wa_phone', 'is_active'])
            ->withTimestamps();
    }

    /**
     * @return BelongsToMany<Department, $this>
     */
    public function managedDepartments(): BelongsToMany
    {
        return $this->belongsToMany(Department::class, 'dept_mgrs', 'user_id', 'dept_id')
            ->withPivot(['org_id'])
            ->withTimestamps();
    }

    public function membershipFor(Organization|int $organization): ?OrganizationMember
    {
        $orgId = $organization instanceof Organization
            ? $organization->id
            : $organization;

        return $this->memberships()
            ->where('org_id', $orgId)
            ->where('is_active', true)
            ->first();
    }

    public function roleIn(Organization|int $organization): ?OrganizationRole
    {
        return $this->membershipFor($organization)?->role;
    }

    /**
     * @return list<int>|null
     */
    public function accessibleDepartmentIds(Organization|int $organization): ?array
    {
        $orgId = $organization instanceof Organization
            ? $organization->id
            : $organization;

        $membership = $this->membershipFor($orgId);

        if (! $membership) {
            return [];
        }

        if ($membership->role->hasCompanyWideVisibility()) {
            return null;
        }

        if ($membership->role === OrganizationRole::Approver) {
            $primaryManaged = Department::forOrganization($orgId)
                ->where('mgr_id', $this->id)
                ->pluck('id')
                ->all();

            $pivotManaged = $this->managedDepartments()
                ->withoutGlobalScope('organization')
                ->wherePivot('org_id', $orgId)
                ->pluck('depts.id')
                ->all();

            $ids = array_values(array_unique(array_filter([
                ...$primaryManaged,
                ...$pivotManaged,
                $membership->dept_id,
            ])));

            return array_map(static fn (mixed $id): int => (int) $id, $ids);
        }

        return $membership->dept_id ? [(int) $membership->dept_id] : [];
    }
}
