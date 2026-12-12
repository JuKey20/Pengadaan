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
 * @property int $pr_id
 * @property int $step_no
 * @property int $aprv_uid
 * @property string $status
 * @property string|null $note
 * @property Carbon|null $decided_at
 * @property string|null $via
 * @property string|null $ip_addr
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Table('pr_aprvs')]
#[Fillable(['org_id', 'pr_id', 'step_no', 'aprv_uid', 'status', 'note', 'decided_at', 'via', 'ip_addr'])]
class ApprovalStep extends Model
{
    use BelongsToOrganization;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'step_no' => 'integer',
            'decided_at' => 'datetime',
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
     * @return BelongsTo<User, $this>
     */
    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'aprv_uid');
    }
}
