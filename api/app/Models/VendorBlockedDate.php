<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VendorBlockedDate extends Model
{
    protected $fillable = [
        'vendor_id',
        'date',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'date' => 'date',
        ];
    }

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }

    public function toApi(): array
    {
        return [
            'date' => $this->date?->format('Y-m-d'),
            'note' => $this->note,
        ];
    }
}
