<?php

namespace App\Models;

use App\Enums\PurchaseOrderStatus;
use App\Enums\PurchaseType;
use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $ulid
 * @property int $org_id
 * @property string $po_no
 * @property int|null $pr_id
 * @property int $vendor_id
 * @property int $dept_id
 * @property int|null $issuer_uid
 * @property PurchaseType $buy_type
 * @property string $currency
 * @property string $subtotal
 * @property string $tax_pct
 * @property string $tax_amt
 * @property string $total_amt
 * @property int $pay_days
 * @property string|null $ship_addr
 * @property string|null $notes
 * @property PurchaseOrderStatus $status
 * @property Carbon|null $sent_at
 * @property Carbon|null $v_conf_at
 * @property Carbon|null $v_eta_dt
 * @property string|null $v_note
 * @property Carbon|null $svc_ok_at
 * @property int|null $svc_ok_uid
 * @property string|null $svc_note
 * @property string|null $pdf_path
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('pos')]
#[Fillable([
    'ulid',
    'org_id',
    'po_no',
    'pr_id',
    'vendor_id',
    'dept_id',
    'issuer_uid',
    'buy_type',
    'currency',
    'subtotal',
    'tax_pct',
    'tax_amt',
    'total_amt',
    'pay_days',
    'ship_addr',
    'notes',
    'status',
    'sent_at',
    'v_conf_at',
    'v_eta_dt',
    'v_note',
    'svc_ok_at',
    'svc_ok_uid',
    'svc_note',
    'pdf_path',
])]
class PurchaseOrder extends Model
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
            'subtotal' => 'decimal:2',
            'tax_pct' => 'decimal:2',
            'tax_amt' => 'decimal:2',
            'total_amt' => 'decimal:2',
            'pay_days' => 'integer',
            'status' => PurchaseOrderStatus::class,
            'sent_at' => 'datetime',
            'v_conf_at' => 'datetime',
            'v_eta_dt' => 'date',
            'svc_ok_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<PurchaseRequest, $this>
     */
    public function purchaseRequest(): BelongsTo
    {
        return $this->belongsTo(PurchaseRequest::class, 'pr_id');
    }

    /**
     * @return BelongsTo<Vendor, $this>
     */
    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class, 'vendor_id');
    }

    /**
     * @return BelongsTo<Department, $this>
     */
    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class, 'dept_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function issuedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'issuer_uid');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function serviceAcceptedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'svc_ok_uid');
    }

    /**
     * @return HasMany<PurchaseOrderItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(PurchaseOrderItem::class, 'po_id');
    }

    /**
     * @return HasMany<GoodsReceipt, $this>
     */
    public function goodsReceipts(): HasMany
    {
        return $this->hasMany(GoodsReceipt::class, 'po_id');
    }

    /**
     * @return HasMany<VendorInvoice, $this>
     */
    public function vendorInvoices(): HasMany
    {
        return $this->hasMany(VendorInvoice::class, 'po_id');
    }
}
