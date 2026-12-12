<?php

namespace App\Models;

use App\Models\Concerns\BelongsToOrganization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $org_id
 * @property int|null $actor_uid
 * @property string $actor_lbl
 * @property string $event
 * @property string $aud_type
 * @property int $aud_id
 * @property array<string, mixed>|null $old_json
 * @property array<string, mixed>|null $new_json
 * @property string|null $ip_addr
 * @property Carbon $created_at
 */
#[Table('audit_logs')]
#[Fillable(['org_id', 'actor_uid', 'actor_lbl', 'event', 'aud_type', 'aud_id', 'old_json', 'new_json', 'ip_addr', 'created_at'])]
class AuditLog extends Model
{
    use BelongsToOrganization;

    public const UPDATED_AT = null;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'old_json' => 'array',
            'new_json' => 'array',
            'created_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_uid');
    }

    /**
     * @return MorphTo<Model, $this>
     */
    public function auditable(): MorphTo
    {
        return $this->morphTo(null, 'aud_type', 'aud_id');
    }
}
