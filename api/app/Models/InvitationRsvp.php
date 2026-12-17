<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InvitationRsvp extends Model
{
    public const STATUS_YES = 'yes';

    public const STATUS_NO = 'no';

    public const STATUS_MAYBE = 'maybe';

    public const STATUSES = [
        self::STATUS_YES,
        self::STATUS_NO,
        self::STATUS_MAYBE,
    ];

    protected $fillable = [
        'invitation_id',
        'name',
        'phone',
        'guests_count',
        'status',
        'note',
        'ip',
    ];

    protected function casts(): array
    {
        return [
            'guests_count' => 'integer',
        ];
    }

    public function invitation(): BelongsTo
    {
        return $this->belongsTo(Invitation::class);
    }

    public function toApi(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'phone' => $this->phone,
            'guests_count' => (int) $this->guests_count,
            'status' => $this->status,
            'note' => $this->note,
            'created_at' => optional($this->created_at)?->toIso8601String(),
        ];
    }
}
