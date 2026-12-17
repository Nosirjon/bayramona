<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Category extends Model
{
    public const ICONS = [
        'ClipboardList', 'Mic', 'Music', 'Camera', 'Video', 'Building2', 'Utensils',
        'Flower2', 'Sparkles', 'Gem', 'Shirt', 'Sparkle', 'CakeSlice', 'Car', 'Disc3', 'Mail', 'Tag',
    ];

    protected $fillable = [
        'code',
        'slug',
        'name',
        'description',
        'icon',
        'color',
        'crm_profile_code',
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

    public function services(): HasMany
    {
        return $this->hasMany(Service::class);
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

    public function toApi(): array
    {
        return [
            'id' => $this->code,
            'slug' => $this->slug,
            'crm_profile' => $this->crm_profile_code ?: CrmProfile::DEFAULT,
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
            'icon' => $this->icon,
            'color' => $this->color,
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
            $code = 'c'.Str::lower(Str::random(6));
        } while (static::query()->where('code', $code)->exists());

        return $code;
    }
}
