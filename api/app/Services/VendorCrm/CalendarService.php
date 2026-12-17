<?php

namespace App\Services\VendorCrm;

use App\Models\CrmProfile;
use App\Models\Order;
use App\Models\Service;
use App\Models\Vendor;
use App\Models\VendorBlockedDate;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

class CalendarService
{
    /** @var list<string> */
    public const BUSY_STATUSES = [
        Order::STATUS_PENDING,
        Order::STATUS_CONFIRMED,
        Order::STATUS_IN_PROGRESS,
    ];

    /**
     * @return list<array{date: string, status: string, orders: list<array<string, mixed>>, note: ?string}>
     */
    public function month(Vendor $vendor, Carbon $from, Carbon $to): array
    {
        $from = $from->copy()->startOfDay();
        $to = $to->copy()->startOfDay();

        $blocked = VendorBlockedDate::query()
            ->where('vendor_id', $vendor->id)
            ->whereBetween('date', [$from->toDateString(), $to->toDateString()])
            ->get()
            ->keyBy(fn (VendorBlockedDate $row) => $row->date->format('Y-m-d'));

        $orders = Order::query()
            ->with(['service:id,code,slug,title,service_type,category_id,vendor_id', 'service.category:id,code,crm_profile_code'])
            ->where('vendor_id', $vendor->id)
            ->whereIn('status', [...self::BUSY_STATUSES, Order::STATUS_COMPLETED])
            ->whereBetween('event_date', [$from->toDateString(), $to->toDateString()])
            ->orderBy('event_time')
            ->get()
            ->groupBy(fn (Order $order) => $order->event_date?->format('Y-m-d'));

        $days = [];
        foreach (CarbonPeriod::create($from, $to) as $day) {
            $key = $day->format('Y-m-d');
            /** @var VendorBlockedDate|null $block */
            $block = $blocked->get($key);
            /** @var Collection<int, Order> $dayOrders */
            $dayOrders = $orders->get($key, collect());
            $activeOrders = $dayOrders->filter(fn (Order $order) => in_array($order->status, self::BUSY_STATUSES, true));

            $status = 'free';
            if ($block) {
                $status = 'blocked';
            } elseif ($activeOrders->isNotEmpty()) {
                $status = $this->isDayFullyBusy($activeOrders) ? 'busy' : 'partial';
            }

            $days[] = [
                'date' => $key,
                'status' => $status,
                'note' => $block?->note,
                'orders' => $dayOrders->map(fn (Order $order) => $this->orderPayload($order))->values()->all(),
            ];
        }

        return $days;
    }

    /**
     * Calendar mode of a service's CRM profile: "single" (one order fills the day),
     * "capacity" (N orders fill it) or "multi" (time slots; a daily-priced service still takes the whole day).
     *
     * @return array{0: string, 1: int}
     */
    private function modeFor(?Service $service): array
    {
        $profile = CrmProfile::forService($service);

        return [$profile->calendar_mode, max(1, (int) $profile->capacity_per_day)];
    }

    /**
     * @param  Collection<int, Order>  $orders
     */
    private function isDayFullyBusy(Collection $orders): bool
    {
        $untimedMulti = 0;
        foreach ($orders as $order) {
            [$mode, $capacity] = $this->modeFor($order->service);
            if ($mode === 'single') {
                return true;
            }
            if ($mode === 'capacity') {
                if ($orders->count() >= $capacity) {
                    return true;
                }
                continue;
            }
            if ($this->isExclusiveDayOrder($order)) {
                return true;
            }
            if (blank($order->event_time)) {
                $untimedMulti++;
            }
        }

        // Slot-based orders without a time: nothing else can be placed around them.
        return $untimedMulti > 0 && $untimedMulti === $orders->count();
    }

    public function isExclusiveDayService(?Service $service): bool
    {
        return ($service?->service_type ?? '') === 'daily';
    }

    public function isExclusiveDayOrder(Order $order): bool
    {
        $order->loadMissing('service:id,service_type');

        return $this->isExclusiveDayService($order->service);
    }

    public function canBook(
        Vendor $vendor,
        Service $service,
        string $date,
        ?string $time = null,
        ?int $hours = null,
        ?int $excludeOrderId = null,
        ?string $endTime = null,
    ): bool {
        $day = Carbon::parse($date)->toDateString();

        if (VendorBlockedDate::query()->where('vendor_id', $vendor->id)->whereDate('date', $day)->exists()) {
            return false;
        }

        $orders = Order::query()
            ->with(['service:id,service_type,category_id,vendor_id', 'service.category:id,code,crm_profile_code'])
            ->where('vendor_id', $vendor->id)
            ->whereDate('event_date', $day)
            ->whereIn('status', self::BUSY_STATUSES)
            ->when($excludeOrderId, fn ($q) => $q->where('id', '!=', $excludeOrderId))
            ->get();

        if ($orders->isEmpty()) {
            return true;
        }

        // The CRM profile decides: a photographer takes one shoot a day, a hall takes N banquets,
        // everyone else books by time slot (and a daily-priced service still takes the whole day).
        [$mode, $capacity] = $this->modeFor($service);
        if ($mode === 'single' || $this->isDayFullyBusy($orders)) {
            return false;
        }
        if ($mode === 'capacity') {
            return $orders->count() < $capacity;
        }

        if ($this->isExclusiveDayService($service)) {
            return false;
        }

        if (! $time) {
            return true;
        }

        $span = max(1, $hours ?? (int) ($service->service_type === 'hourly' ? 2 : 1));
        $start = $this->minutes($time);
        $end = $endTime ? $this->endMinutes($start, $endTime) : $start + ($span * 60);

        foreach ($orders as $order) {
            if (! $order->event_time) {
                continue;
            }
            $otherStart = $this->minutes(substr((string) $order->event_time, 0, 5));
            $otherSpan = max(1, (int) ($order->hours ?: 2));
            $otherEnd = $order->event_end_time
                ? $this->endMinutes($otherStart, $order->event_end_time)
                : $otherStart + ($otherSpan * 60);
            if ($start < $otherEnd && $end > $otherStart) {
                return false;
            }
        }

        return true;
    }

    /** @deprecated Prefer canBook with service context */
    public function isDateOpen(Vendor $vendor, string $date): bool
    {
        $day = Carbon::parse($date)->toDateString();

        if (VendorBlockedDate::query()->where('vendor_id', $vendor->id)->whereDate('date', $day)->exists()) {
            return false;
        }

        $orders = Order::query()
            ->with('service:id,service_type')
            ->where('vendor_id', $vendor->id)
            ->whereDate('event_date', $day)
            ->whereIn('status', self::BUSY_STATUSES)
            ->get();

        if ($orders->isEmpty()) {
            return true;
        }

        foreach ($orders as $order) {
            if ($this->isExclusiveDayOrder($order)) {
                return false;
            }
        }

        // Non-exclusive day still "open" for availability listing without a service.
        return true;
    }

    /**
     * @return list<string>
     */
    public function closedDates(Vendor $vendor, Carbon $from, Carbon $to, ?Service $service = null): array
    {
        $closed = [];
        foreach ($this->month($vendor, $from, $to) as $day) {
            if ($day['status'] === 'blocked') {
                $closed[] = $day['date'];
                continue;
            }
            if (! $service) {
                if ($day['status'] === 'busy') {
                    $closed[] = $day['date'];
                }
                continue;
            }
            if (! $this->canBook($vendor, $service, $day['date'])) {
                $closed[] = $day['date'];
            }
        }

        return $closed;
    }

    public function block(Vendor $vendor, string $date, ?string $note = null): VendorBlockedDate
    {
        $day = Carbon::parse($date)->startOfDay();
        if ($day->lt(now()->startOfDay())) {
            throw ValidationException::withMessages([
                'date' => __('api.date_unavailable'),
            ]);
        }

        return VendorBlockedDate::query()->updateOrCreate(
            [
                'vendor_id' => $vendor->id,
                'date' => $day->toDateString(),
            ],
            [
                'note' => $note ? trim($note) : null,
            ],
        );
    }

    public function unblock(Vendor $vendor, string $date): void
    {
        VendorBlockedDate::query()
            ->where('vendor_id', $vendor->id)
            ->whereDate('date', Carbon::parse($date)->toDateString())
            ->delete();
    }

    /**
     * @return array<string, mixed>
     */
    private function orderPayload(Order $order): array
    {
        return [
            'id' => $order->id,
            'number' => $order->number,
            'status' => $order->status,
            'payment_status' => $order->payment_status,
            'amount_paid' => (int) $order->amount_paid,
            'client_name' => $order->client_name,
            'client_phone' => $order->client_phone,
            'event_time' => $order->event_time,
            'event_end_time' => $order->event_end_time,
            'hours' => $order->hours,
            'days' => $order->days,
            'quantity' => $order->quantity,
            'guest_count' => (int) $order->guest_count,
            'notes' => $order->notes,
            'stage' => $order->stage,
            'details' => (object) ($order->details ?? []),
            'crm_profile' => CrmProfile::codeForService($order->service),
            'total_amount' => (int) $order->total_amount,
            'service_type' => $order->service?->service_type,
            'service_slug' => $order->service?->slug,
            'service_title' => [
                'ru' => $order->service?->title['ru'] ?? '',
                'uz' => $order->service?->title['uz'] ?? '',
                'en' => $order->service?->title['en'] ?? '',
            ],
        ];
    }

    /** An end earlier than the start is after midnight. */
    private function endMinutes(int $start, string $endTime): int
    {
        $end = $this->minutes($endTime);

        return $end <= $start ? $end + 1440 : $end;
    }

    private function minutes(string $time): int
    {
        [$h, $m] = array_map('intval', explode(':', substr($time, 0, 5)));

        return ($h * 60) + $m;
    }
}
