<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderComment extends Model
{
    protected $fillable = [
        'order_id',
        'user_id',
        'kind',
        'body',
    ];

    public const KIND_NOTE = 'note';

    public const KIND_CHANGE = 'change';

    public function isChange(): bool
    {
        return $this->kind === self::KIND_CHANGE;
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
