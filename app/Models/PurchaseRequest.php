<?php

namespace App\Models;

use App\Enums\PurchaseRequestStatus;
use App\Enums\PurchaseType;
use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $ulid
 * @property int $organization_id
 * @property string $pr_number
 * @property int $requester_id
 * @property int $department_id
 * @property int|null $suggested_vendor_id
 * @property PurchaseType $purchase_type
 * @property string $title
 * @property string|null $justification
 * @property Carbon|null $needed_by_date
 * @property string $currency
 * @property string $subtotal
 * @property string $tax_rate
 * @property string $tax_amount
 * @property string $total_amount
 * @property PurchaseRequestStatus $status
 * @property bool $over_budget_flagged
 * @property Carbon|null $submitted_at
 * @property Carbon|null $approved_at
 * @property Carbon|null $rejected_at
 * @property string|null $rejection_reason
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'ulid',
    'organization_id',
    'pr_number',
    'requester_id',
    'department_id',
    'suggested_vendor_id',
    'purchase_type',
    'title',
    'justification',
    'needed_by_date',
    'currency',
    'subtotal',
    'tax_rate',
    'tax_amount',
    'total_amount',
    'status',
    'over_budget_flagged',
    'submitted_at',
    'approved_at',
    'rejected_at',
    'rejection_reason',
])]
class PurchaseRequest extends Model
{
    use BelongsToOrganization, HasUlids;

    /**
     * @return list<string>
     */
    public function uniqueIds(): array
    {
        return ['ulid'];
    }

    public function getRouteKeyName(): string
    {
        return 'ulid';
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'purchase_type' => PurchaseType::class,
            'needed_by_date' => 'date',
            'subtotal' => 'decimal:2',
            'tax_rate' => 'decimal:2',
            'tax_amount' => 'decimal:2',
            'total_amount' => 'decimal:2',
            'status' => PurchaseRequestStatus::class,
            'over_budget_flagged' => 'boolean',
            'submitted_at' => 'datetime',
            'approved_at' => 'datetime',
            'rejected_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requester_id');
    }

    /**
     * @return BelongsTo<Department, $this>
     */
    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    /**
     * @return BelongsTo<Vendor, $this>
     */
    public function suggestedVendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class, 'suggested_vendor_id');
    }

    /**
     * @return HasMany<PurchaseRequestItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(PurchaseRequestItem::class);
    }

    /**
     * @return HasMany<ApprovalStep, $this>
     */
    public function approvalSteps(): HasMany
    {
        return $this->hasMany(ApprovalStep::class)->orderBy('step_order');
    }

    /**
     * @return HasOne<PurchaseOrder, $this>
     */
    public function purchaseOrder(): HasOne
    {
        return $this->hasOne(PurchaseOrder::class);
    }
}
