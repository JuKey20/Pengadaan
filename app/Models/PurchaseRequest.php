<?php

namespace App\Models;

use App\Enums\PurchaseRequestStatus;
use App\Enums\PurchaseType;
use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $ulid
 * @property int $org_id
 * @property string $pr_no
 * @property int $req_uid
 * @property int $dept_id
 * @property int|null $vendor_id
 * @property PurchaseType $buy_type
 * @property string $title
 * @property string|null $reason
 * @property Carbon|null $need_dt
 * @property string $currency
 * @property string $subtotal
 * @property string $tax_pct
 * @property string $tax_amt
 * @property string $total_amt
 * @property PurchaseRequestStatus $status
 * @property bool $over_bgt
 * @property Carbon|null $submit_at
 * @property Carbon|null $aprv_at
 * @property Carbon|null $rej_at
 * @property string|null $rej_note
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('prs')]
#[Fillable([
    'ulid',
    'org_id',
    'pr_no',
    'req_uid',
    'dept_id',
    'vendor_id',
    'buy_type',
    'title',
    'reason',
    'need_dt',
    'currency',
    'subtotal',
    'tax_pct',
    'tax_amt',
    'total_amt',
    'status',
    'over_bgt',
    'submit_at',
    'aprv_at',
    'rej_at',
    'rej_note',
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
            'buy_type' => PurchaseType::class,
            'need_dt' => 'date',
            'subtotal' => 'decimal:2',
            'tax_pct' => 'decimal:2',
            'tax_amt' => 'decimal:2',
            'total_amt' => 'decimal:2',
            'status' => PurchaseRequestStatus::class,
            'over_bgt' => 'boolean',
            'submit_at' => 'datetime',
            'aprv_at' => 'datetime',
            'rej_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'req_uid');
    }

    /**
     * @return BelongsTo<Department, $this>
     */
    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class, 'dept_id');
    }

    /**
     * @return BelongsTo<Vendor, $this>
     */
    public function suggestedVendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class, 'vendor_id');
    }

    /**
     * @return HasMany<PurchaseRequestItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(PurchaseRequestItem::class, 'pr_id');
    }

    /**
     * @return HasMany<ApprovalStep, $this>
     */
    public function approvalSteps(): HasMany
    {
        return $this->hasMany(ApprovalStep::class, 'pr_id')->orderBy('step_no');
    }

    /**
     * @return HasOne<PurchaseOrder, $this>
     */
    public function purchaseOrder(): HasOne
    {
        return $this->hasOne(PurchaseOrder::class, 'pr_id');
    }
}
