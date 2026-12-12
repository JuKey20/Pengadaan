<?php

namespace App\Models;

use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $org_id
 * @property string $code
 * @property string $name
 * @property string|null $pic_name
 * @property string|null $email
 * @property string|null $wa_phone
 * @property string|null $address
 * @property string|null $tax_id
 * @property string|null $bank_name
 * @property string|null $bank_acct
 * @property string|null $bank_hold
 * @property int $pay_days
 * @property bool $is_active
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('vendors')]
#[Fillable([
    'org_id',
    'code',
    'name',
    'pic_name',
    'email',
    'wa_phone',
    'address',
    'tax_id',
    'bank_name',
    'bank_acct',
    'bank_hold',
    'pay_days',
    'is_active',
])]
class Vendor extends Model
{
    use BelongsToOrganization;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'pay_days' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return HasMany<PurchaseOrder, $this>
     */
    public function purchaseOrders(): HasMany
    {
        return $this->hasMany(PurchaseOrder::class, 'vendor_id');
    }

    /**
     * @return HasMany<VendorInvoice, $this>
     */
    public function vendorInvoices(): HasMany
    {
        return $this->hasMany(VendorInvoice::class, 'vendor_id');
    }

    /**
     * @return HasMany<CatalogItem, $this>
     */
    public function catalogItems(): HasMany
    {
        return $this->hasMany(CatalogItem::class, 'vendor_id');
    }
}
