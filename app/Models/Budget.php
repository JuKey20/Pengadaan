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
 * @property int $dept_id
 * @property string $period_type
 * @property Carbon $start_dt
 * @property Carbon $end_dt
 * @property string $currency
 * @property string $alloc_amt
 * @property string|null $notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('budgets')]
#[Fillable(['org_id', 'dept_id', 'period_type', 'start_dt', 'end_dt', 'currency', 'alloc_amt', 'notes'])]
class Budget extends Model
{
    use BelongsToOrganization;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'start_dt' => 'date',
            'end_dt' => 'date',
            'alloc_amt' => 'decimal:2',
        ];
    }

    /**
     * @return BelongsTo<Department, $this>
     */
    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class, 'dept_id');
    }
}
