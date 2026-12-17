<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Subscription extends Model
{
    public const STATUS_PENDING = 'pending';

    public const STATUS_ACTIVE = 'active';

    public const STATUS_CANCELLED = 'cancelled';

    public const STATUS_EXPIRED = 'expired';

    public const STATUSES = [
        self::STATUS_PENDING,
        self::STATUS_ACTIVE,
        self::STATUS_CANCELLED,
        self::STATUS_EXPIRED,
    ];

    public const STATUS_LABELS = [
        self::STATUS_PENDING => 'Ожидает',
        self::STATUS_ACTIVE => 'Активна',
        self::STATUS_CANCELLED => 'Отменена',
        self::STATUS_EXPIRED => 'Истекла',
    ];

    public const PAYMENT_METHODS = [
        'cash' => 'Наличные',
        'bank_transfer' => 'Банковский перевод',
        'card' => 'Банковская карта',
        'payme' => 'Payme',
        'click' => 'Click',
        'other' => 'Другое',
    ];

    protected $fillable = [
        'vendor_id',
        'subscription_plan_id',
        'status',
        'starts_at',
        'expires_at',
        'cancelled_at',
        'amount_paid',
        'currency',
        'payment_method',
        'payment_reference',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'starts_at' => 'date',
            'expires_at' => 'date',
            'cancelled_at' => 'datetime',
            'amount_paid' => 'integer',
        ];
    }

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(SubscriptionPlan::class, 'subscription_plan_id');
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_ACTIVE)->whereDate('expires_at', '>=', now());
    }

    public function isLive(): bool
    {
        return $this->status === self::STATUS_ACTIVE && $this->expires_at?->gte(now()->startOfDay());
    }

    public function statusLabel(): string
    {
        if ($this->status === self::STATUS_ACTIVE && ! $this->isLive()) {
            return self::STATUS_LABELS[self::STATUS_EXPIRED];
        }

        return self::STATUS_LABELS[$this->status] ?? $this->status;
    }

    public function statusPill(): string
    {
        if ($this->status === self::STATUS_ACTIVE && ! $this->isLive()) {
            return 'pill-off';
        }

        return match ($this->status) {
            self::STATUS_ACTIVE => 'pill-on',
            self::STATUS_PENDING => 'pill-wait',
            default => 'pill-off',
        };
    }

    public function amountLabel(): string
    {
        return number_format((int) $this->amount_paid, 0, ',', ' ').' сум';
    }

    public function paymentMethodLabel(): string
    {
        return self::PAYMENT_METHODS[$this->payment_method] ?? ($this->payment_method ?: '—');
    }

    public function daysRemaining(): int
    {
        if (! $this->isLive()) {
            return 0;
        }

        return max(0, (int) now()->startOfDay()->diffInDays($this->expires_at, false));
    }

    public function activate(): void
    {
        $this->update([
            'status' => self::STATUS_ACTIVE,
            'starts_at' => now()->toDateString(),
            'cancelled_at' => null,
        ]);
    }

    public function cancel(): void
    {
        $this->update([
            'status' => self::STATUS_CANCELLED,
            'cancelled_at' => now(),
        ]);
    }

    public function expire(): void
    {
        $this->update([
            'status' => self::STATUS_EXPIRED,
        ]);
    }

    public function renew(): void
    {
        $from = $this->expires_at && $this->expires_at->gte(now()->startOfDay())
            ? $this->expires_at->copy()
            : now()->startOfDay();
        $days = max(1, (int) ($this->plan?->duration_days ?: 30));

        $this->update([
            'status' => self::STATUS_ACTIVE,
            'starts_at' => $this->isLive() ? $this->starts_at : now()->toDateString(),
            'expires_at' => $from->addDays($days)->toDateString(),
            'cancelled_at' => null,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function toApi(): array
    {
        $this->loadMissing('plan');

        return [
            'id' => $this->id,
            'status' => $this->isLive()
                ? self::STATUS_ACTIVE
                : ($this->status === self::STATUS_ACTIVE ? self::STATUS_EXPIRED : $this->status),
            'starts_at' => $this->starts_at?->toDateString(),
            'expires_at' => $this->expires_at?->toDateString(),
            'days_remaining' => $this->daysRemaining(),
            'amount_paid' => (int) $this->amount_paid,
            'plan' => $this->plan?->toApi(),
        ];
    }
}
