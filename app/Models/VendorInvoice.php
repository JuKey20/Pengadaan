<?php

namespace App\Models;

use App\Enums\InvoiceMatchStatus;
use App\Enums\PaymentStatus;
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
 * @property int $po_id
 * @property int $vendor_id
 * @property string $inv_no
 * @property Carbon $inv_dt
 * @property Carbon|null $due_dt
 * @property string $currency
 * @property string $subtotal
 * @property string $tax_amt
 * @property string $total_amt
 * @property string|null $file_path
 * @property string $src_type
 * @property InvoiceMatchStatus $match_stat
 * @property array<string, mixed>|null $match_json
 * @property string|null $ovr_note
 * @property int|null $ovr_uid
 * @property PaymentStatus $pay_stat
 * @property Carbon|null $paid_at
 * @property string|null $pay_file
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('invoices')]
#[Fillable([
    'ulid',
    'org_id',
    'po_id',
    'vendor_id',
    'inv_no',
    'inv_dt',
    'due_dt',
    'currency',
    'subtotal',
    'tax_amt',
    'total_amt',
    'file_path',
    'src_type',
    'match_stat',
    'match_json',
    'ovr_note',
    'ovr_uid',
    'pay_stat',
    'paid_at',
    'pay_file',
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
            'inv_dt' => 'date',
            'due_dt' => 'date',
            'subtotal' => 'decimal:2',
            'tax_amt' => 'decimal:2',
            'total_amt' => 'decimal:2',
            'match_stat' => InvoiceMatchStatus::class,
            'match_json' => 'array',
            'pay_stat' => PaymentStatus::class,
            'paid_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<PurchaseOrder, $this>
     */
    public function purchaseOrder(): BelongsTo
    {
        return $this->belongsTo(PurchaseOrder::class, 'po_id');
    }

    /**
     * @return BelongsTo<Vendor, $this>
     */
    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class, 'vendor_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function overrideBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'ovr_uid');
    }

    /**
     * @return HasMany<VendorInvoiceItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(VendorInvoiceItem::class, 'inv_id');
    }
}
