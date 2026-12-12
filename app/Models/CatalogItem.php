<?php

namespace App\Models;

use App\Enums\PurchaseType;
use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $org_id
 * @property string|null $sku
 * @property string $name
 * @property string|null $desc
 * @property string $unit
 * @property PurchaseType $buy_type
 * @property int|null $vendor_id
 * @property string $currency
 * @property string $last_price
 * @property bool $is_active
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('items')]
#[Fillable([
    'org_id',
    'sku',
    'name',
    'desc',
    'unit',
    'buy_type',
    'vendor_id',
    'currency',
    'last_price',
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
            'buy_type' => PurchaseType::class,
            'last_price' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<Vendor, $this>
     */
    public function defaultVendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class, 'vendor_id');
    }
}
