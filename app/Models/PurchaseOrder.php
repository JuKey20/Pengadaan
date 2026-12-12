<?php

namespace App\Models;

use App\Enums\PurchaseOrderStatus;
use App\Enums\PurchaseType;
use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $ulid
 * @property int $organization_id
 * @property string $po_number
 * @property int|null $purchase_request_id
 * @property int $vendor_id
 * @property int $department_id
 * @property int|null $issued_by_user_id
 * @property PurchaseType $purchase_type
 * @property string $currency
 * @property string $subtotal
 * @property string $tax_rate
 * @property string $tax_amount
 * @property string $total_amount
 * @property int $payment_terms_days
 * @property string|null $shipping_address
 * @property string|null $notes
 * @property PurchaseOrderStatus $status
 * @property Carbon|null $sent_at
 * @property Carbon|null $vendor_confirmed_at
 * @property Carbon|null $vendor_eta_date
 * @property string|null $vendor_note
 * @property Carbon|null $service_accepted_at
 * @property int|null $service_accepted_by_user_id
 * @property string|null $service_acceptance_note
 * @property string|null $pdf_path
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'ulid',
    'organization_id',
    'po_number',
    'purchase_request_id',
    'vendor_id',
    'department_id',
    'issued_by_user_id',
    'purchase_type',
    'currency',
    'subtotal',
    'tax_rate',
    'tax_amount',
    'total_amount',
    'payment_terms_days',
    'shipping_address',
    'notes',
    'status',
    'sent_at',
    'vendor_confirmed_at',
    'vendor_eta_date',
    'vendor_note',
    'service_accepted_at',
    'service_accepted_by_user_id',
    'service_acceptance_note',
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
            'purchase_type' => PurchaseType::class,
            'subtotal' => 'decimal:2',
            'tax_rate' => 'decimal:2',
            'tax_amount' => 'decimal:2',
            'total_amount' => 'decimal:2',
            'payment_terms_days' => 'integer',
            'status' => PurchaseOrderStatus::class,
            'sent_at' => 'datetime',
            'vendor_confirmed_at' => 'datetime',
            'vendor_eta_date' => 'date',
            'service_accepted_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<PurchaseRequest, $this>
     */
    public function purchaseRequest(): BelongsTo
    {
        return $this->belongsTo(PurchaseRequest::class);
    }

    /**
     * @return BelongsTo<Vendor, $this>
     */
    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }

    /**
     * @return BelongsTo<Department, $this>
     */
    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function issuedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'issued_by_user_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function serviceAcceptedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'service_accepted_by_user_id');
    }

    /**
     * @return HasMany<PurchaseOrderItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(PurchaseOrderItem::class);
    }

    /**
     * @return HasMany<GoodsReceipt, $this>
     */
    public function goodsReceipts(): HasMany
    {
        return $this->hasMany(GoodsReceipt::class);
    }

    /**
     * @return HasMany<VendorInvoice, $this>
     */
    public function vendorInvoices(): HasMany
    {
        return $this->hasMany(VendorInvoice::class);
    }
}
