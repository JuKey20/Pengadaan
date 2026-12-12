<?php

namespace App\Models;

use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $org_id
 * @property int $plan_id
 * @property string $gateway
 * @property string|null $gw_sub_id
 * @property string $currency
 * @property string $status
 * @property Carbon|null $trial_end
 * @property Carbon|null $start_at
 * @property Carbon|null $end_at
 * @property Carbon|null $cancel_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('subs')]
#[Fillable(['org_id', 'plan_id', 'gateway', 'gw_sub_id', 'currency', 'status', 'trial_end', 'start_at', 'end_at', 'cancel_at'])]
class Subscription extends Model
{
    use BelongsToOrganization;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'trial_end' => 'datetime',
            'start_at' => 'datetime',
            'end_at' => 'datetime',
            'cancel_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Plan, $this>
     */
    public function plan(): BelongsTo
    {
        return $this->belongsTo(Plan::class, 'plan_id');
    }
}
