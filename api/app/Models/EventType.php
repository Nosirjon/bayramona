<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class EventType extends Model
{
    public const ICONS = [
        'Heart',
        'Sparkles',
        'Cake',
        'Briefcase',
        'PartyPopper',
        'Users',
        'Gift',
        'Gem',
        'CalendarHeart',
        'Music',
        'Baby',
        'Church',
    ];

    protected $fillable = [
        'code',
        'slug',
        'name',
        'description',
        'icon',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'name' => 'array',
            'description' => 'array',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('sort_order')->orderBy('id');
    }

    public function nameRu(): string
    {
        return (string) ($this->name['ru'] ?? $this->name['en'] ?? '');
    }

    /**
     * @return array<string, mixed>
     */
    public function toApi(): array
    {
        return [
            'id' => $this->code,
            'slug' => $this->slug,
            'name' => [
                'ru' => $this->name['ru'] ?? '',
                'uz' => $this->name['uz'] ?? '',
                'en' => $this->name['en'] ?? '',
            ],
            'description' => [
                'ru' => $this->description['ru'] ?? '',
                'uz' => $this->description['uz'] ?? '',
                'en' => $this->description['en'] ?? '',
            ],
            'icon' => $this->icon ?: 'Sparkles',
            'sort_order' => $this->sort_order,
            'is_active' => $this->is_active,
        ];
    }

    public static function makeSlug(string $value): string
    {
        $slug = Str::slug($value, '-', 'en');

        return $slug !== '' ? $slug : Str::lower(Str::random(8));
    }

    public static function makeCode(): string
    {
        do {
            $code = 'e'.Str::lower(Str::random(6));
        } while (static::query()->where('code', $code)->exists());

        return $code;
    }
}
