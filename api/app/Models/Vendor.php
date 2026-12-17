<?php

namespace App\Models;

use App\Support\Media;
use App\Support\Phone;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Vendor extends Model
{
    protected $fillable = [
        'code',
        'slug',
        'name',
        'description',
        'phone',
        'email',
        'instagram',
        'telegram',
        'city',
        'cover_image',
        'cover_focus_x',
        'cover_focus_y',
        'rating',
        'reviews_count',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'description' => 'array',
            'cover_focus_x' => 'float',
            'cover_focus_y' => 'float',
            'rating' => 'float',
            'reviews_count' => 'integer',
            'is_active' => 'boolean',
            'crm_types' => 'array',
        ];
    }

    public function services(): HasMany
    {
        return $this->hasMany(Service::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }

    public function blockedDates(): HasMany
    {
        return $this->hasMany(VendorBlockedDate::class);
    }

    public function currentSubscription(): ?Subscription
    {
        return $this->subscriptions()
            ->with('plan')
            ->active()
            ->whereHas('plan', fn ($query) => $query->access())
            ->latest('expires_at')
            ->first();
    }

    public function currentFeaturedSubscription(): ?Subscription
    {
        return $this->subscriptions()
            ->with('plan')
            ->active()
            ->whereHas('plan', fn ($query) => $query->featured())
            ->latest('expires_at')
            ->first();
    }

    public function pendingSubscription(?string $type = SubscriptionPlan::TYPE_ACCESS): ?Subscription
    {
        return $this->subscriptions()
            ->with('plan')
            ->where('status', Subscription::STATUS_PENDING)
            ->whereHas('plan', fn ($query) => $query->where('type', $type))
            ->latest()
            ->first();
    }

    public function canFeatureServices(): bool
    {
        return (bool) $this->currentFeaturedSubscription();
    }

    public function featureExpiresAt(): ?\Illuminate\Support\Carbon
    {
        $subscription = $this->currentFeaturedSubscription();
        if (! $subscription?->expires_at) {
            return null;
        }

        return $subscription->expires_at->copy()->endOfDay();
    }

    public function featuredSlots(): int
    {
        $plan = $this->currentFeaturedSubscription()?->plan;
        if (! $plan) {
            return 0;
        }

        return $plan->isUnlimitedServices() ? PHP_INT_MAX : max(1, (int) $plan->max_services);
    }

    public function featuredUsed(): int
    {
        return $this->services()->where('is_featured', true)->count();
    }

    public function syncFeaturedUntilFromSubscription(): void
    {
        $until = $this->featureExpiresAt();
        if (! $until) {
            $this->clearFeaturedServices();

            return;
        }

        $this->services()->where('is_featured', true)->update([
            'featured_until' => $until,
        ]);
    }

    public function clearFeaturedServices(): void
    {
        $this->services()->where('is_featured', true)->update([
            'is_featured' => false,
            'featured_until' => null,
        ]);
    }

    public static function forUser(?User $user): ?self
    {
        if (! $user) {
            return null;
        }

        if ($user->email) {
            $match = static::query()
                ->whereRaw('lower(email) = ?', [mb_strtolower((string) $user->email)])
                ->first();
            if ($match) {
                return $match;
            }
        }

        if ($user->phone_digits) {
            foreach (static::query()->whereNotNull('phone')->cursor() as $vendor) {
                if (Phone::isValid((string) $vendor->phone) && Phone::e164((string) $vendor->phone) === $user->phone_digits) {
                    return $vendor;
                }
            }
        }

        return null;
    }

    /** Whether this account opens the vendor's cabinet: the same email or the same phone. */
    public function isRunBy(User $user): bool
    {
        if ($user->email && $this->email && mb_strtolower((string) $user->email) === mb_strtolower((string) $this->email)) {
            return true;
        }

        return (bool) $user->phone_digits && Phone::isValid((string) $this->phone)
            && Phone::e164((string) $this->phone) === $user->phone_digits;
    }

    /**
     * An email opens the cabinet of the vendor that has it, and nobody checks that the email is
     * really the user's. So an email of a vendor with a different phone must not be accepted.
     */
    public static function emailIsTaken(string $email, ?string $phoneDigits): bool
    {
        return static::query()
            ->whereRaw('lower(email) = ?', [mb_strtolower(trim($email))])
            ->get()
            ->contains(fn (self $vendor) => ! $phoneDigits
                || ! Phone::isValid((string) $vendor->phone)
                || Phone::e164((string) $vendor->phone) !== $phoneDigits);
    }

    public static function ensureForUser(?User $user): ?self
    {
        if (! $user || $user->role !== User::ROLE_VENDOR) {
            return static::forUser($user);
        }

        $existing = static::forUser($user);
        if ($existing) {
            return $existing;
        }

        $name = trim((string) $user->name) !== '' ? $user->name : 'Поставщик';

        return static::query()->create([
            'code' => static::makeCode(),
            'slug' => static::makeSlug($name),
            'name' => $name,
            'description' => ['ru' => '', 'uz' => '', 'en' => ''],
            'phone' => $user->phone,
            'email' => $user->email,
            'city' => 'Ташкент',
            'is_active' => true,
        ]);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function refreshReviewStats(): void
    {
        $query = Review::query()
            ->approved()
            ->whereHas('service', fn ($service) => $service->where('vendor_id', $this->id));

        $count = (int) $query->count();
        $average = $query->avg('rating');

        $this->forceFill([
            'reviews_count' => $count,
            'rating' => $count > 0 ? round((float) $average, 1) : $this->rating,
        ])->saveQuietly();
    }

    /**
     * Focal point for the vendor cover crop (percentages 0–100).
     *
     * @return array{x: float, y: float}
     */
    public function coverFocus(): array
    {
        return [
            'x' => Service::clampFocus($this->cover_focus_x),
            'y' => Service::clampFocus($this->cover_focus_y),
        ];
    }

    public function toApi(): array
    {
        return [
            'id' => $this->code,
            'slug' => $this->slug,
            'name' => $this->name,
            'description' => [
                'ru' => $this->description['ru'] ?? '',
                'uz' => $this->description['uz'] ?? '',
                'en' => $this->description['en'] ?? '',
            ],
            'phone' => $this->phone ?? '',
            'email' => $this->email ?? '',
            'instagram' => $this->instagram,
            'telegram' => $this->telegram,
            'city' => $this->city,
            'cover_image' => Media::url($this->cover_image) ?? '',
            'cover_focus' => $this->coverFocus(),
            'rating' => (float) $this->rating,
            'reviews_count' => $this->reviews_count,
            'is_active' => $this->is_active,
        ];
    }

    public static function makeCode(): string
    {
        do {
            $code = 'v'.Str::lower(Str::random(6));
        } while (static::query()->where('code', $code)->exists());

        return $code;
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
