<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VendorExpense extends Model
{
    public const CATEGORY_STAFF = 'staff';

    public const CATEGORY_RENT = 'rent';

    public const CATEGORY_OTHER = 'other';

    public const CATEGORIES = [
        self::CATEGORY_STAFF,
        self::CATEGORY_RENT,
        self::CATEGORY_OTHER,
    ];

    protected $fillable = [
        'vendor_id',
        'date',
        'category',
        'title',
        'amount',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'date' => 'date',
            'amount' => 'integer',
        ];
    }

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function toApi(): array
    {
        return [
            'id' => $this->id,
            'date' => $this->date?->toDateString(),
            'category' => $this->category,
            'title' => $this->title,
            'amount' => (int) $this->amount,
            'note' => $this->note,
        ];
    }
}
