<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Order extends Model
{
    public const STATUS_PENDING = 'pending';

    public const STATUS_CONFIRMED = 'confirmed';

    public const STATUS_IN_PROGRESS = 'in_progress';

    public const STATUS_COMPLETED = 'completed';

    public const STATUS_CANCELLED = 'cancelled';

    public const STATUSES = [
        self::STATUS_PENDING,
        self::STATUS_CONFIRMED,
        self::STATUS_IN_PROGRESS,
        self::STATUS_COMPLETED,
        self::STATUS_CANCELLED,
    ];

    public const STATUS_LABELS = [
        self::STATUS_PENDING => 'Ожидает',
        self::STATUS_CONFIRMED => 'Подтверждён',
        self::STATUS_IN_PROGRESS => 'В работе',
        self::STATUS_COMPLETED => 'Завершён',
        self::STATUS_CANCELLED => 'Отменён',
    ];

    public const PAYMENT_UNPAID = 'unpaid';

    public const PAYMENT_PARTIAL = 'partial';

    public const PAYMENT_PAID = 'paid';

    public const PAYMENT_STATUSES = [
        self::PAYMENT_UNPAID,
        self::PAYMENT_PARTIAL,
        self::PAYMENT_PAID,
    ];

    public const PAYMENT_LABELS = [
        self::PAYMENT_UNPAID => 'Не оплачен',
        self::PAYMENT_PARTIAL => 'Частично',
        self::PAYMENT_PAID => 'Оплачен',
    ];

    public const SOURCE_DIRECT = 'direct';

    public const SOURCE_CONSTRUCTOR = 'constructor';

    public const SOURCE_HELP = 'help';

    /** Left by a client on the vendor's own request link (Instagram, Telegram, business card). */
    public const SOURCE_LEAD = 'lead';

    public const SOURCES = [
        self::SOURCE_DIRECT,
        self::SOURCE_CONSTRUCTOR,
        self::SOURCE_HELP,
        self::SOURCE_LEAD,
    ];

    public const SOURCE_LABELS = [
        self::SOURCE_DIRECT => 'Прямая заявка',
        self::SOURCE_CONSTRUCTOR => 'Конструктор',
        self::SOURCE_HELP => 'Подбор пакета',
        self::SOURCE_LEAD => 'Ссылка поставщика',
    ];

    protected $fillable = [
        'number',
        'user_id',
        'service_id',
        'vendor_id',
        'client_name',
        'client_phone',
        'client_phone_digits',
        'client_email',
        'event_date',
        'event_time',
        'event_end_time',
        'guest_count',
        'hours',
        'days',
        'quantity',
        'notes',
        'total_amount',
        'amount_paid',
        'status',
        'stage',
        'payment_status',
        'source',
        'package_code',
        'details',
    ];

    protected function casts(): array
    {
        return [
            'event_date' => 'date',
            'guest_count' => 'integer',
            'hours' => 'integer',
            'days' => 'integer',
            'quantity' => 'integer',
            'total_amount' => 'integer',
            'amount_paid' => 'integer',
            'details' => 'array',
        ];
    }

    /** The CRM profile of the service's category; "general" when none is set. */
    public function crmProfile(): CrmProfile
    {
        $this->loadMissing('service.category');

        return CrmProfile::forService($this->service);
    }

    /**
     * Moves the order to a core status and keeps the funnel stage consistent with it:
     * an explicit stage is used when it maps onto that status, otherwise the profile's
     * first stage for the status.
     */
    public function applyStatus(string $status, ?string $stage = null): void
    {
        $profile = $this->crmProfile();
        $this->status = $status;
        $this->stage = $stage !== null && $profile->statusForStage($stage) === $status ? $stage : $profile->defaultStageFor($status);
    }

    public function syncPaymentStatusFromAmount(): void
    {
        $total = max(0, (int) $this->total_amount);
        $paid = max(0, (int) $this->amount_paid);
        if ($total > 0 && $paid >= $total) {
            $this->amount_paid = $total;
            $this->payment_status = self::PAYMENT_PAID;

            return;
        }
        if ($paid > 0) {
            $this->payment_status = self::PAYMENT_PARTIAL;

            return;
        }
        if ($this->payment_status === self::PAYMENT_PAID && $paid === 0 && $total > 0) {
            $this->amount_paid = $total;

            return;
        }
        $this->payment_status = self::PAYMENT_UNPAID;
    }

    public function effectivePaidAmount(): int
    {
        $total = max(0, (int) $this->total_amount);
        $paid = max(0, (int) $this->amount_paid);
        if ($this->payment_status === self::PAYMENT_PAID && $paid === 0) {
            return $total;
        }

        return min($paid, $total);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }

    public function comments(): HasMany
    {
        return $this->hasMany(OrderComment::class)->latest();
    }

    public function logStatusAndPayment(?User $user, string $oldStatus, string $oldPayment, ?string $oldStage = null): void
    {
        $lines = [];
        if ($oldStage !== null && $oldStage !== $this->stage && $this->stage !== null) {
            // The funnel stage in the vendor's own words; the core status line below is for admins.
            $profile = $this->crmProfile();
            $from = $profile->stage($oldStage)['name']['ru'] ?? $oldStage;
            $to = $profile->stage($this->stage)['name']['ru'] ?? $this->stage;
            $lines[] = "Этап: {$from} → {$to}";
        }
        if ($oldStatus !== $this->status) {
            $from = self::STATUS_LABELS[$oldStatus] ?? $oldStatus;
            $lines[] = "Статус: {$from} → {$this->statusLabel()}";
        }
        if ($oldPayment !== $this->payment_status) {
            $from = self::PAYMENT_LABELS[$oldPayment] ?? $oldPayment;
            $lines[] = "Оплата: {$from} → {$this->paymentLabel()}";
        }
        if ($lines === []) {
            return;
        }

        $this->comments()->create([
            'user_id' => $user?->id,
            'kind' => OrderComment::KIND_CHANGE,
            'body' => implode("\n", $lines),
        ]);
    }

    public function isPending(): bool
    {
        return $this->status === self::STATUS_PENDING;
    }

    public function statusLabel(): string
    {
        return self::STATUS_LABELS[$this->status] ?? $this->status;
    }

    public function statusPill(): string
    {
        return match ($this->status) {
            self::STATUS_CONFIRMED, self::STATUS_COMPLETED => 'pill-on',
            self::STATUS_CANCELLED => 'pill-off',
            default => 'pill-wait',
        };
    }

    public function paymentLabel(): string
    {
        return self::PAYMENT_LABELS[$this->payment_status] ?? $this->payment_status;
    }

    public function paymentPill(): string
    {
        return match ($this->payment_status) {
            self::PAYMENT_PAID => 'pill-on',
            self::PAYMENT_PARTIAL => 'pill-wait',
            default => 'pill-off',
        };
    }

    public function sourceLabel(): string
    {
        return self::SOURCE_LABELS[$this->source] ?? $this->source;
    }

    public function isPackage(): bool
    {
        return filled($this->package_code);
    }

    public function isHelpRequest(): bool
    {
        return $this->source === self::SOURCE_HELP;
    }

    public function amountLabel(): string
    {
        return number_format((int) $this->total_amount, 0, ',', ' ').' сум';
    }

    public function belongsToUser(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        if ($this->user_id && (int) $this->user_id === (int) $user->id) {
            return true;
        }

        return $user->phone_digits
            && $this->client_phone_digits
            && $this->client_phone_digits === $user->phone_digits;
    }

    /**
     * The vendor whose cabinet shows this order runs it. The service may have been handed to
     * another vendor since: that must not lock the order for the one who took it.
     */
    public function isRunBy(?User $user): bool
    {
        if (! $user) {
            return false;
        }
        $this->loadMissing('vendor');

        return $this->vendor ? $this->vendor->isRunBy($user) : (bool) $this->service?->isOwnedBy($user);
    }

    /**
     * @return list<string>
     */
    public function allowedNextStatusesFor(?User $user): array
    {
        if ($user?->isAdmin()) {
            return array_values(array_diff(self::STATUSES, [$this->status]));
        }

        if ($this->isRunBy($user)) {
            return match ($this->status) {
                self::STATUS_PENDING => [self::STATUS_CONFIRMED, self::STATUS_CANCELLED],
                self::STATUS_CONFIRMED => [self::STATUS_IN_PROGRESS, self::STATUS_COMPLETED, self::STATUS_CANCELLED],
                self::STATUS_IN_PROGRESS => [self::STATUS_COMPLETED, self::STATUS_CANCELLED],
                default => [],
            };
        }

        if ($this->belongsToUser($user) && $this->isPending()) {
            return [self::STATUS_CANCELLED];
        }

        return [];
    }

    public function toApi(?User $viewer = null): array
    {
        $this->loadMissing(['service.vendor', 'service.category', 'vendor']);
        $service = $this->service;
        $title = $service?->title ?? [];
        $viewer ??= auth('sanctum')->user();

        return [
            'id' => $this->id,
            'number' => $this->number,
            'status' => $this->status,
            'stage' => $this->stage,
            'payment_status' => $this->payment_status,
            'source' => $this->source ?? self::SOURCE_DIRECT,
            'package_code' => $this->package_code,
            'client_name' => $this->client_name,
            'client_phone' => $this->client_phone,
            'client_email' => $this->client_email,
            'event_date' => $this->event_date?->toDateString(),
            'event_time' => $this->event_time,
            'event_end_time' => $this->event_end_time,
            'guest_count' => $this->guest_count,
            'hours' => $this->hours,
            'days' => $this->days,
            'quantity' => $this->quantity,
            'notes' => $this->notes,
            'details' => (object) ($this->details ?? []),
            'crm_profile' => CrmProfile::codeForService($service),
            'total_amount' => $this->total_amount,
            'amount_paid' => $this->effectivePaidAmount(),
            'amount_due' => max(0, (int) $this->total_amount - $this->effectivePaidAmount()),
            'allowed_next_statuses' => $this->allowedNextStatusesFor($viewer),
            'can_manage' => (bool) ($viewer && ($viewer->isAdmin() || $this->isRunBy($viewer))),
            'created_at' => $this->created_at?->toIso8601String(),
            'service' => $service ? [
                'id' => $service->code,
                'slug' => $service->slug,
                'service_type' => $service->service_type,
                'title' => [
                    'ru' => $title['ru'] ?? '',
                    'uz' => $title['uz'] ?? '',
                    'en' => $title['en'] ?? '',
                ],
            ] : null,
            'vendor' => $this->vendor ? [
                'id' => $this->vendor->code,
                'name' => $this->vendor->name,
            ] : null,
        ];
    }

    public static function makeNumber(): string
    {
        do {
            $number = 'BR-'.Str::upper(Str::random(6));
        } while (static::query()->where('number', $number)->exists());

        return $number;
    }
}
