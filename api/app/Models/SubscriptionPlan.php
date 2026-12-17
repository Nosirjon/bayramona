<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class SubscriptionPlan extends Model
{
    public const TYPE_ACCESS = 'access';

    public const TYPE_FEATURED = 'featured';

    public const TYPES = [
        self::TYPE_ACCESS => 'Кабинет',
        self::TYPE_FEATURED => 'Топ в каталоге',
    ];

    protected $fillable = [
        'name',
        'slug',
        'type',
        'description',
        'price',
        'currency',
        'duration_days',
        'max_services',
        'max_orders_per_month',
        'featured_placement',
        'priority_support',
        'analytics_access',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'duration_days' => 'integer',
            'max_services' => 'integer',
            'max_orders_per_month' => 'integer',
            'featured_placement' => 'boolean',
            'priority_support' => 'boolean',
            'analytics_access' => 'boolean',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }

    public function activeSubscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class)->where('status', Subscription::STATUS_ACTIVE);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('sort_order')->orderBy('price');
    }

    public function scopeAccess(Builder $query): Builder
    {
        return $query->where('type', self::TYPE_ACCESS);
    }

    public function scopeFeatured(Builder $query): Builder
    {
        return $query->where('type', self::TYPE_FEATURED);
    }

    public function isAccess(): bool
    {
        return ($this->type ?: self::TYPE_ACCESS) === self::TYPE_ACCESS;
    }

    public function isFeatured(): bool
    {
        return $this->type === self::TYPE_FEATURED;
    }

    public function typeLabel(): string
    {
        return self::TYPES[$this->type] ?? self::TYPES[self::TYPE_ACCESS];
    }

    public function priceLabel(): string
    {
        return number_format((int) $this->price, 0, ',', ' ').' сум';
    }

    public function durationLabel(): string
    {
        $days = (int) $this->duration_days;
        if ($days >= 365) {
            $years = intdiv($days, 365);

            return $years.' '.($years === 1 ? 'год' : 'лет');
        }
        if ($days >= 30) {
            $months = intdiv($days, 30);

            return $months.' '.($months === 1 ? 'месяц' : 'мес.');
        }

        return $days.' дн.';
    }

    public function servicesLimitLabel(): string
    {
        return (int) $this->max_services === 0 ? 'безлимит' : (string) $this->max_services;
    }

    public function ordersLimitLabel(): string
    {
        return (int) $this->max_orders_per_month === 0 ? 'безлимит' : (string) $this->max_orders_per_month;
    }

    public function isUnlimitedServices(): bool
    {
        return (int) $this->max_services === 0;
    }

    public function isUnlimitedOrders(): bool
    {
        return (int) $this->max_orders_per_month === 0;
    }

    /**
     * @return array<string, mixed>
     */
    public function toApi(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'type' => $this->type ?: self::TYPE_ACCESS,
            'description' => $this->description,
            'price' => (int) $this->price,
            'duration_days' => (int) $this->duration_days,
            'max_services' => (int) $this->max_services,
            'max_orders_per_month' => (int) $this->max_orders_per_month,
            'featured_placement' => $this->isFeatured() || $this->featured_placement,
            'priority_support' => $this->priority_support,
            'analytics_access' => $this->analytics_access,
            'unlimited_services' => $this->isUnlimitedServices(),
            'unlimited_orders' => $this->isUnlimitedOrders(),
        ];
    }

    public static function makeSlug(string $value, ?int $ignoreId = null): string
    {
        $base = Str::slug($value, '-', 'en');
        if ($base === '') {
            $base = Str::lower(Str::random(8));
        }

        $slug = $base;
        $i = 2;
        while (static::query()->where('slug', $slug)->when($ignoreId, fn ($query) => $query->whereKeyNot($ignoreId))->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }
}
