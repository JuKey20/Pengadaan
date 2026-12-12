<?php

namespace App\Models;

use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $org_id
 * @property int|null $dept_id
 * @property string $name
 * @property string $min_amt
 * @property string|null $max_amt
 * @property int $priority
 * @property bool $is_active
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('aprv_rules')]
#[Fillable(['org_id', 'dept_id', 'name', 'min_amt', 'max_amt', 'priority', 'is_active'])]
class ApprovalRule extends Model
{
    use BelongsToOrganization;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'min_amt' => 'decimal:2',
            'max_amt' => 'decimal:2',
            'priority' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<Department, $this>
     */
    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class, 'dept_id');
    }

    /**
     * @return HasMany<ApprovalRuleStep, $this>
     */
    public function steps(): HasMany
    {
        return $this->hasMany(ApprovalRuleStep::class, 'rule_id')->orderBy('step_no');
    }
}
