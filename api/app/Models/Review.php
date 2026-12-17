<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Review extends Model
{
    public const MODERATION_PENDING = 'pending';

    public const MODERATION_APPROVED = 'approved';

    public const MODERATION_REJECTED = 'rejected';

    public const MODERATION = [
        self::MODERATION_PENDING => 'На модерации',
        self::MODERATION_APPROVED => 'На сайте',
        self::MODERATION_REJECTED => 'Отклонён',
    ];

    protected $fillable = [
        'user_id',
        'service_id',
        'rating',
        'comment',
        'moderation_status',
    ];

    protected function casts(): array
    {
        return [
            'rating' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::saved(function (self $review) {
            Service::query()->find($review->service_id)?->refreshReviewStats();
        });
        static::deleted(function (self $review) {
            Service::query()->find($review->service_id)?->refreshReviewStats();
        });
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function scopeApproved(Builder $query): Builder
    {
        return $query->where('moderation_status', self::MODERATION_APPROVED);
    }

    public function scopePending(Builder $query): Builder
    {
        return $query->where('moderation_status', self::MODERATION_PENDING);
    }

    public function isApproved(): bool
    {
        return $this->moderation_status === self::MODERATION_APPROVED;
    }

    public function isPending(): bool
    {
        return $this->moderation_status === self::MODERATION_PENDING;
    }

    public function moderationLabel(): string
    {
        return self::MODERATION[$this->moderation_status] ?? self::MODERATION[self::MODERATION_PENDING];
    }

    /**
     * @return array<string, mixed>
     */
    public function toApi(bool $includeStatus = false): array
    {
        $this->loadMissing('user');

        $payload = [
            'id' => $this->id,
            'author' => $this->user?->name ?? '',
            'rating' => $this->rating,
            'comment' => $this->comment,
            'created_at' => $this->created_at?->toAtomString(),
        ];

        if ($includeStatus) {
            $payload['status'] = $this->moderation_status;
            $payload['is_approved'] = $this->isApproved();
        }

        return $payload;
    }
}
