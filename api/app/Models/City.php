<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\In;

class City extends Model
{
    protected $fillable = [
        'slug',
        'name',
        'latitude',
        'longitude',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'name' => 'array',
            'latitude' => 'float',
            'longitude' => 'float',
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
     * Canonical city value stored on services/vendors.
     *
     * @return list<string>
     */
    public static function names(): array
    {
        $fallback = config('api.cities', []);

        try {
            if (! Schema::hasTable('cities')) {
                return $fallback;
            }

            $names = static::query()
                ->ordered()
                ->get()
                ->map(fn (self $city) => $city->nameRu())
                ->filter()
                ->values()
                ->all();

            return $names !== [] ? $names : $fallback;
        } catch (\Throwable) {
            return $fallback;
        }
    }

    public static function rule(): In
    {
        return Rule::in(static::names());
    }

    /**
     * @return array<string, mixed>
     */
    public function toApi(): array
    {
        return [
            'slug' => $this->slug,
            'name' => [
                'ru' => $this->name['ru'] ?? '',
                'uz' => $this->name['uz'] ?? '',
                'en' => $this->name['en'] ?? '',
            ],
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'sort_order' => $this->sort_order,
        ];
    }

    public static function makeSlug(string $value): string
    {
        $slug = Str::slug($value, '-', 'ru');
        if ($slug === '') {
            $slug = Str::slug($value, '-', 'en');
        }

        return $slug !== '' ? $slug : Str::lower(Str::random(8));
    }

    public function usageCount(): int
    {
        $name = $this->nameRu();
        if ($name === '') {
            return 0;
        }

        return Service::query()->where('city', $name)->count()
            + Vendor::query()->where('city', $name)->count();
    }

    public function renameUsages(string $from, string $to): void
    {
        if ($from === '' || $to === '' || $from === $to) {
            return;
        }

        Service::query()->where('city', $from)->update(['city' => $to]);
        Vendor::query()->where('city', $from)->update(['city' => $to]);
    }
}
