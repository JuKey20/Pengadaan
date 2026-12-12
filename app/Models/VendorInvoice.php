<?php

namespace App\Models;

use App\Enums\InvoiceMatchStatus;
use App\Enums\PaymentStatus;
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
 * @property int $purchase_order_id
 * @property int $vendor_id
 * @property string $invoice_number
 * @property Carbon $invoice_date
 * @property Carbon|null $due_date
 * @property string $currency
 * @property string $subtotal
 * @property string $tax_amount
 * @property string $total_amount
 * @property string|null $attachment_path
 * @property string $submitted_by
 * @property InvoiceMatchStatus $match_status
 * @property array<string, mixed>|null $match_summary_json
 * @property string|null $override_reason
 * @property int|null $override_by_user_id
 * @property PaymentStatus $payment_status
 * @property Carbon|null $paid_at
 * @property string|null $payment_proof_path
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'ulid',
    'organization_id',
    'purchase_order_id',
    'vendor_id',
    'invoice_number',
    'invoice_date',
    'due_date',
    'currency',
    'subtotal',
    'tax_amount',
    'total_amount',
    'attachment_path',
    'submitted_by',
    'match_status',
    'match_summary_json',
    'override_reason',
    'override_by_user_id',
    'payment_status',
    'paid_at',
    'payment_proof_path',
])]
class VendorInvoice extends Model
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
            'invoice_date' => 'date',
            'due_date' => 'date',
            'subtotal' => 'decimal:2',
            'tax_amount' => 'decimal:2',
            'total_amount' => 'decimal:2',
            'match_status' => InvoiceMatchStatus::class,
            'match_summary_json' => 'array',
            'payment_status' => PaymentStatus::class,
            'paid_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<PurchaseOrder, $this>
     */
    public function purchaseOrder(): BelongsTo
    {
        return $this->belongsTo(PurchaseOrder::class);
    }

    /**
     * @return BelongsTo<Vendor, $this>
     */
    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function overrideBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'override_by_user_id');
    }

    /**
     * @return HasMany<VendorInvoiceItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(VendorInvoiceItem::class);
    }
}
