<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $ulid
 * @property string $name
 * @property string $slug
 * @property string|null $logo_path
 * @property string $currency
 * @property string $locale
 * @property string $tax_lbl
 * @property string $tax_pct
 * @property string $po_pfx
 * @property int $po_seq
 * @property string $pr_pfx
 * @property int $pr_seq
 * @property string $grn_pfx
 * @property int $grn_seq
 * @property string $budget_mode
 * @property string $tol_pct
 * @property string $wa_driver
 * @property string|null $slack_url
 * @property bool $is_demo
 * @property Carbon|null $trial_end
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('orgs')]
#[Fillable([
    'ulid',
    'name',
    'slug',
    'logo_path',
    'currency',
    'locale',
    'tax_lbl',
    'tax_pct',
    'po_pfx',
    'po_seq',
    'pr_pfx',
    'pr_seq',
    'grn_pfx',
    'grn_seq',
    'budget_mode',
    'tol_pct',
    'wa_driver',
    'slack_url',
    'is_demo',
    'trial_end',
])]
class Organization extends Model
{
    use HasUlids;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'logo_path' => null,
        'currency' => 'IDR',
        'locale' => 'id',
        'tax_lbl' => 'PPN',
        'tax_pct' => '11.00',
        'po_pfx' => 'PO',
        'po_seq' => 1,
        'pr_pfx' => 'PR',
        'pr_seq' => 1,
        'grn_pfx' => 'GRN',
        'grn_seq' => 1,
        'budget_mode' => 'warn',
        'tol_pct' => '1.00',
        'wa_driver' => 'log',
        'slack_url' => null,
        'is_demo' => false,
        'trial_end' => null,
    ];

    /**
     * @return list<string>
     */
    public function uniqueIds(): array
    {
        return ['ulid'];
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'tax_pct' => 'decimal:2',
            'tol_pct' => 'decimal:2',
            'po_seq' => 'integer',
            'pr_seq' => 'integer',
            'grn_seq' => 'integer',
            'is_demo' => 'boolean',
            'trial_end' => 'datetime',
        ];
    }

    /**
     * @return HasMany<OrganizationMember, $this>
     */
    public function members(): HasMany
    {
        return $this->hasMany(OrganizationMember::class, 'org_id');
    }

    /**
     * @return HasMany<OrgInvite, $this>
     */
    public function invites(): HasMany
    {
        return $this->hasMany(OrgInvite::class, 'org_id');
    }

    /**
     * @return BelongsToMany<User, $this>
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'org_users', 'org_id', 'user_id')
            ->withPivot(['dept_id', 'role', 'wa_phone', 'is_active'])
            ->withTimestamps();
    }

    /**
     * @return HasMany<Department, $this>
     */
    public function departments(): HasMany
    {
        return $this->hasMany(Department::class, 'org_id');
    }

    /**
     * @return HasMany<Budget, $this>
     */
    public function budgets(): HasMany
    {
        return $this->hasMany(Budget::class, 'org_id');
    }

    /**
     * @return HasMany<Vendor, $this>
     */
    public function vendors(): HasMany
    {
        return $this->hasMany(Vendor::class, 'org_id');
    }

    /**
     * @return HasMany<CatalogItem, $this>
     */
    public function catalogItems(): HasMany
    {
        return $this->hasMany(CatalogItem::class, 'org_id');
    }

    /**
     * @return HasMany<ApprovalRule, $this>
     */
    public function approvalRules(): HasMany
    {
        return $this->hasMany(ApprovalRule::class, 'org_id');
    }

    /**
     * @return HasMany<PurchaseRequest, $this>
     */
    public function purchaseRequests(): HasMany
    {
        return $this->hasMany(PurchaseRequest::class, 'org_id');
    }

    /**
     * @return HasMany<PurchaseOrder, $this>
     */
    public function purchaseOrders(): HasMany
    {
        return $this->hasMany(PurchaseOrder::class, 'org_id');
    }

    /**
     * @return HasMany<VendorInvoice, $this>
     */
    public function vendorInvoices(): HasMany
    {
        return $this->hasMany(VendorInvoice::class, 'org_id');
    }

    /**
     * @return HasMany<Subscription, $this>
     */
    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class, 'org_id');
    }

    /**
     * @return HasOne<Subscription, $this>
     */
    public function activeSubscription(): HasOne
    {
        return $this->hasOne(Subscription::class, 'org_id')->latestOfMany();
    }
}
