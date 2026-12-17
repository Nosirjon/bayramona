<?php

namespace App\Models;

use App\Support\Media;
use App\Support\Phone;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class Service extends Model
{
    public const TYPES = [
        'piece' => 'За услугу',
        'daily' => 'За день',
        'hourly' => 'Почасовая',
        'custom' => 'Под запрос',
        'per_guest' => 'С гостя',
    ];

    public const PRICE_LABELS = [
        'piece' => 'Цена за услугу, сум',
        'daily' => 'Цена за день, сум',
        'hourly' => 'Цена за час, сум',
        'custom' => 'Ориентир цены, сум',
        'per_guest' => 'Цена с гостя, сум',
    ];

    public const BOOKING = [
        'phone' => 'Только звонок',
        'form' => 'Заявка',
        'both' => 'Звонок и заявка',
    ];

    public const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

    public const MAX_IMAGES = 8;

    public const MAX_VIDEOS = 5;

    public const MODERATION_PENDING = 'pending';

    public const MODERATION_APPROVED = 'approved';

    public const MODERATION_REJECTED = 'rejected';

    public const MODERATION = [
        self::MODERATION_PENDING => 'На модерации',
        self::MODERATION_APPROVED => 'На сайте',
        self::MODERATION_REJECTED => 'Отклонена',
    ];

    protected $fillable = [
        'code',
        'slug',
        'vendor_id',
        'category_id',
        'title',
        'description',
        'additional_info',
        'seo',
        'price',
        'price_negotiable',
        'min_quantity',
        'max_quantity',
        'service_type',
        'booking_method',
        'requires_date',
        'advance_booking_days',
        'available_days',
        'available_from',
        'available_to',
        'city',
        'phone',
        'latitude',
        'longitude',
        'social_links',
        'images',
        'cover_focus_x',
        'cover_focus_y',
        'videos',
        'rating',
        'reviews_count',
        'view_count',
        'is_active',
        'is_featured',
        'featured_until',
        'moderation_status',
    ];

    protected function casts(): array
    {
        return [
            'title' => 'array',
            'description' => 'array',
            'additional_info' => 'array',
            'seo' => 'array',
            'images' => 'array',
            'cover_focus_x' => 'float',
            'cover_focus_y' => 'float',
            'videos' => 'array',
            'available_days' => 'array',
            'social_links' => 'array',
            'price' => 'integer',
            'price_negotiable' => 'boolean',
            'min_quantity' => 'integer',
            'max_quantity' => 'integer',
            'requires_date' => 'boolean',
            'advance_booking_days' => 'integer',
            'latitude' => 'float',
            'longitude' => 'float',
            'rating' => 'float',
            'reviews_count' => 'integer',
            'view_count' => 'integer',
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
            'featured_until' => 'datetime',
            'moderation_status' => 'string',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (self $service) {
            if (! $service->code) {
                $service->code = static::makeCode();
            }
            if (! $service->moderation_status) {
                $service->moderation_status = self::MODERATION_PENDING;
            }
        });
    }

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function scopeActive(Builder $query): Builder
    {
        $table = $query->getModel()->getTable();

        return $query
            ->where("{$table}.is_active", true)
            ->where("{$table}.moderation_status", self::MODERATION_APPROVED)
            ->whereHas('category', fn (Builder $category) => $category->where('is_active', true))
            ->whereHas('vendor', fn (Builder $vendor) => $vendor->where('is_active', true));
    }

    public function titleRu(): string
    {
        return (string) ($this->title['ru'] ?? $this->title['en'] ?? '');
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

    public function coverUrl(): ?string
    {
        return Media::url($this->images[0] ?? null);
    }

    public function siteUrl(string $locale = 'ru'): string
    {
        return config('api.web_url').'/'.$locale.'/services/'.$this->slug;
    }

    /**
     * @return array{title: string, description: string, keywords: string}
     */
    public function seoLocale(string $locale): array
    {
        $row = is_array($this->seo) ? ($this->seo[$locale] ?? []) : [];

        return [
            'title' => trim((string) ($row['title'] ?? '')),
            'description' => trim((string) ($row['description'] ?? '')),
            'keywords' => trim((string) ($row['keywords'] ?? '')),
        ];
    }

    /**
     * @return array{title: array<string, string>, description: array<string, string>, keywords: array<string, string>}
     */
    public function seoPayload(): array
    {
        $payload = ['title' => [], 'description' => [], 'keywords' => []];
        foreach (['ru', 'uz', 'en'] as $locale) {
            $row = $this->seoLocale($locale);
            $payload['title'][$locale] = $row['title'];
            $payload['description'][$locale] = $row['description'];
            $payload['keywords'][$locale] = $row['keywords'];
        }

        return $payload;
    }

    /**
     * @return list<string>
     */
    public function imageUrls(): array
    {
        return Media::urls($this->images ?? []);
    }

    /**
     * Focal point for the catalog cover crop (percentages 0–100).
     *
     * @return array{x: float, y: float}
     */
    public function coverFocus(): array
    {
        return [
            'x' => $this->clampFocus($this->cover_focus_x),
            'y' => $this->clampFocus($this->cover_focus_y),
        ];
    }

    public static function clampFocus(mixed $value): float
    {
        if (! is_numeric($value)) {
            return 50.0;
        }

        return round(min(100, max(0, (float) $value)), 2);
    }

    /**
     * @return list<string>
     */
    public function videoUrls(): array
    {
        return Media::urls($this->videos ?? []);
    }

    public function toApi(): array
    {
        $this->loadMissing(['vendor', 'category']);

        $social = $this->social_links ?? [];

        return [
            'id' => $this->code,
            'slug' => $this->slug,
            'vendor_id' => $this->vendor?->code,
            'category_id' => $this->category?->code,
            'category_slug' => $this->category?->slug,
            'crm_profile' => CrmProfile::codeForService($this),
            'title' => [
                'ru' => $this->title['ru'] ?? '',
                'uz' => $this->title['uz'] ?? '',
                'en' => $this->title['en'] ?? '',
            ],
            'description' => [
                'ru' => $this->description['ru'] ?? '',
                'uz' => $this->description['uz'] ?? '',
                'en' => $this->description['en'] ?? '',
            ],
            'additional_info' => [
                'ru' => $this->additional_info['ru'] ?? '',
                'uz' => $this->additional_info['uz'] ?? '',
                'en' => $this->additional_info['en'] ?? '',
            ],
            'price' => $this->price,
            'price_negotiable' => $this->price_negotiable,
            'min_quantity' => $this->min_quantity,
            'max_quantity' => $this->max_quantity,
            'service_type' => $this->service_type,
            'booking_method' => $this->booking_method,
            'requires_date' => $this->requires_date,
            'advance_booking_days' => $this->advance_booking_days,
            'available_days' => $this->available_days ?? [],
            'available_from' => $this->available_from,
            'available_to' => $this->available_to,
            'city' => $this->city,
            'phone' => $this->phone ?: $this->vendor?->phone,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'social_links' => [
                'instagram' => $social['instagram'] ?? $this->vendor?->instagram,
                'telegram' => $social['telegram'] ?? $this->vendor?->telegram,
                'whatsapp' => $social['whatsapp'] ?? null,
            ],
            'images' => $this->imageUrls(),
            'cover_focus' => $this->coverFocus(),
            'videos' => $this->videoUrls(),
            'rating' => (float) $this->rating,
            'reviews_count' => (int) $this->reviews_count,
            'view_count' => (int) $this->view_count,
            'is_featured' => $this->isFeaturedLive(),
            'seo' => $this->seoPayload(),
            'is_active' => $this->is_active,
            'moderation_status' => $this->moderation_status ?: self::MODERATION_PENDING,
            'vendor' => $this->vendor?->toApi(),
        ];
    }

    public function isFeaturedLive(?Carbon $at = null): bool
    {
        if (! $this->is_featured) {
            return false;
        }

        $at ??= now();
        if ($this->featured_until && $this->featured_until->lt($at)) {
            return false;
        }

        return true;
    }

    /**
     * Ranking weight for catalog "top" placement.
     * Featured services (admin or vendor with featured plan) rank above the rest.
     * Binding: featured_until cutoff datetime.
     */
    public static function featuredRankSql(): string
    {
        return <<<'SQL'
CASE
  WHEN services.is_featured = 1 AND (services.featured_until IS NULL OR services.featured_until > ?) THEN 1
  ELSE 0
END
SQL;
    }

    /** @return array{0: string} */
    public static function featuredRankBindings(?Carbon $at = null): array
    {
        $at ??= now();

        return [$at->toDateTimeString()];
    }

    /**
     * @return array<string, mixed>
     */
    public function toVendorApi(): array
    {
        return $this->toApi() + [
            'image_keys' => array_values($this->images ?? []),
            'video_keys' => array_values($this->videos ?? []),
            'featured_until' => $this->featured_until?->toIso8601String(),
        ];
    }

    public function isOwnedBy(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        $this->loadMissing('vendor');
        $vendor = $this->vendor;
        if (! $vendor) {
            return false;
        }

        if ($user->email && $vendor->email && strcasecmp((string) $user->email, (string) $vendor->email) === 0) {
            return true;
        }

        if ($user->phone_digits && $vendor->phone && Phone::isValid($vendor->phone)
            && $user->phone_digits === Phone::e164($vendor->phone)) {
            return true;
        }

        return false;
    }

    public function acceptsOnlineBooking(): bool
    {
        return in_array($this->booking_method, ['form', 'both'], true);
    }

    public function earliestBookingDate(): Carbon
    {
        $days = max(0, (int) $this->advance_booking_days);

        return now()->startOfDay()->addDays($days);
    }

    public function isDateBookable(string $date): bool
    {
        $day = Carbon::parse($date)->startOfDay();
        if ($day->lt($this->earliestBookingDate())) {
            return false;
        }

        $days = array_map('intval', $this->available_days ?? []);
        if ($days === []) {
            return true;
        }

        return in_array($day->isoWeekday() - 1, $days, true);
    }

    public function isTimeBookable(?string $time): bool
    {
        if (! $time || ! $this->available_from || ! $this->available_to) {
            return true;
        }

        return $time >= $this->available_from && $time <= $this->available_to;
    }

    public function refreshReviewStats(): void
    {
        $approved = $this->reviews()->approved();
        $count = (int) $approved->count();
        $average = $approved->avg('rating');

        $this->forceFill([
            'reviews_count' => $count,
            'rating' => $count > 0 ? round((float) $average, 1) : $this->rating,
        ])->saveQuietly();

        $this->vendor?->refreshReviewStats();
    }

    /**
     * @return array<int, int>
     */
    public function reviewBreakdown(): array
    {
        $rows = $this->reviews()
            ->approved()
            ->selectRaw('rating, count(*) as total')
            ->groupBy('rating')
            ->pluck('total', 'rating');

        $result = [];
        for ($star = 1; $star <= 5; $star++) {
            $result[$star] = (int) ($rows[$star] ?? 0);
        }

        return $result;
    }

    public function recordView(Request $request): bool
    {
        if ($this->isCrawler((string) $request->userAgent())) {
            return false;
        }

        $key = 'service-view:'.$this->id.':'.sha1((string) ($request->ip() ?: 'unknown'));

        if (! Cache::add($key, 1, now()->addHours(6))) {
            return false;
        }

        $this->increment('view_count');

        return true;
    }

    private function isCrawler(string $userAgent): bool
    {
        if ($userAgent === '') {
            return true;
        }

        return (bool) preg_match(
            '/googlebot|bingbot|yandex|baiduspider|duckduckbot|facebookexternalhit|twitterbot|slackbot|linkedinbot|applebot|semrush|ahrefs|mj12bot|dotbot|bytespider|petalbot/i',
            $userAgent
        );
    }

    public static function publishedBySlug(string $slug): ?self
    {
        return static::query()
            ->active()
            ->with(['vendor', 'category'])
            ->where(fn ($query) => $query->where('slug', $slug)->orWhere('code', $slug))
            ->first();
    }

    public static function makeCode(): string
    {
        do {
            $code = 's'.Str::lower(Str::random(6));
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
