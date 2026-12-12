<?php

namespace App\Models;

use App\Enums\PurchaseType;
use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $organization_id
 * @property string|null $sku
 * @property string $name
 * @property string|null $description
 * @property string $unit
 * @property PurchaseType $purchase_type
 * @property int|null $default_vendor_id
 * @property string $currency
 * @property string $last_unit_price
 * @property bool $is_active
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'organization_id',
    'sku',
    'name',
    'description',
    'unit',
    'purchase_type',
    'default_vendor_id',
    'currency',
    'last_unit_price',
    'is_active',
])]
class CatalogItem extends Model
{
    use BelongsToOrganization;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'purchase_type' => PurchaseType::class,
            'last_unit_price' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<Vendor, $this>
     */
    public function defaultVendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class, 'default_vendor_id');
    }
}
