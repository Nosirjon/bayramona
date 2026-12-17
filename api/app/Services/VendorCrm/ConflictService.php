<?php

namespace App\Services\VendorCrm;

use App\Models\CrmProfile;
use App\Models\Order;
use App\Models\Service;
use App\Models\Vendor;
use App\Models\VendorBlockedDate;
use Carbon\Carbon;
use Illuminate\Support\Collection;

/**
 * What stands in the way of an order, in the vendor's own cabinet. Unlike CalendarService::canBook
 * (a yes/no rule for clients) this only informs: the vendor sees the orders and may save anyway.
 *
 *  - no start time: the order takes the whole day;
 *  - no end time: until start + hours, or until midnight when there are no hours either;
 *  - end earlier than start: the event finishes after midnight.
 */
class ConflictService
{
    /** Travel time kept between two orders, minutes. */
    public const TRAVEL = 60;

    /**
     * @return array{blocked: bool, hit: list<array<string, mixed>>, tight: list<array<string, mixed>>, near: list<array<string, mixed>>, capacity: int|null}
     */
    public function check(
        Vendor $vendor,
        ?Service $service,
        string $date,
        ?string $time,
        ?string $endTime,
        ?int $hours = null,
        ?int $excludeOrderId = null,
    ): array {
        $day = Carbon::parse($date)->startOfDay();
        $mine = $this->span($day, $time, $endTime, $hours);

        $orders = Order::query()
            ->where('vendor_id', $vendor->id)
            ->where('status', '!=', Order::STATUS_CANCELLED)
            // Neighbouring days matter too: a party that ends at 02:00 meets the next morning.
            ->whereDate('event_date', '>=', $day->copy()->subDay()->toDateString())
            ->whereDate('event_date', '<=', $day->copy()->addDay()->toDateString())
            ->when($excludeOrderId, fn ($q) => $q->where('id', '!=', $excludeOrderId))
            ->orderBy('event_date')
            ->orderBy('event_time')
            ->get();

        $hit = collect();
        $tight = collect();
        $near = collect();
        foreach ($orders as $order) {
            $sameDay = $order->event_date->isSameDay($day);
            $theirs = $this->span($order->event_date->copy()->startOfDay(), $order->event_time, $order->event_end_time, $order->hours);
            if ($mine === null || $theirs === null) {
                if ($sameDay) {
                    $hit->push($order);
                }
                continue;
            }
            if ($this->overlap($mine, $theirs, 0)) {
                $hit->push($order);
            } elseif ($this->overlap($mine, $theirs, self::TRAVEL)) {
                $tight->push($order);
            } elseif ($sameDay) {
                $near->push($order);
            }
        }

        // A hall takes N banquets a day and does not travel: orders get in the way only when it is full.
        $capacity = null;
        $profile = CrmProfile::forService($service);
        if ($profile->calendar_mode === 'capacity') {
            $near = $hit->merge($tight)->merge($near)->filter(fn (Order $o) => $o->event_date->isSameDay($day))->values();
            $tight = collect();
            $capacity = max(1, (int) $profile->capacity_per_day);
            $full = $near->count() >= $capacity;
            $hit = $full ? $near : collect();
            $near = $full ? collect() : $near;
        }

        return [
            'blocked' => VendorBlockedDate::query()->where('vendor_id', $vendor->id)->whereDate('date', $day->toDateString())->exists(),
            'hit' => $this->payload($hit),
            'tight' => $this->payload($tight),
            'near' => $this->payload($near),
            // Orders a day the hall can take; null when orders are compared by time.
            'capacity' => $capacity,
        ];
    }

    /** Whole hours an order lasts, rounded up; null when the end is not known. */
    public static function hoursBetween(?string $time, ?string $endTime): ?int
    {
        if (blank($time) || blank($endTime)) {
            return null;
        }
        $minutes = self::minutes($endTime) - self::minutes($time);
        if ($minutes <= 0) {
            $minutes += 1440;
        }

        return max(1, min(24, (int) ceil($minutes / 60)));
    }

    /**
     * @return array{0: int, 1: int}|null  absolute minutes; null when the order takes the whole day
     */
    private function span(Carbon $day, ?string $time, ?string $endTime, ?int $hours): ?array
    {
        if (blank($time)) {
            return null;
        }
        // Calendar days, not seconds, so a clock change cannot shift the result.
        $base = (int) Carbon::parse('2000-01-01')->startOfDay()->diffInDays($day->copy()->startOfDay()) * 1440;
        $start = self::minutes($time);
        if (filled($endTime)) {
            $end = self::minutes($endTime);
            if ($end <= $start) {
                $end += 1440;
            }
        } else {
            $end = $hours ? $start + $hours * 60 : 1440;
        }

        return [$base + $start, $base + $end];
    }

    /**
     * @param  array{0: int, 1: int}  $a
     * @param  array{0: int, 1: int}  $b
     */
    private function overlap(array $a, array $b, int $gap): bool
    {
        return $a[0] < $b[1] + $gap && $b[0] < $a[1] + $gap;
    }

    private static function minutes(string $time): int
    {
        [$h, $m] = array_map('intval', explode(':', substr($time, 0, 5)));

        return $h * 60 + $m;
    }

    /**
     * @param  Collection<int, Order>  $orders
     * @return list<array<string, mixed>>
     */
    private function payload(Collection $orders): array
    {
        return $orders->map(fn (Order $order) => [
            'id' => $order->id,
            'client_name' => $order->client_name,
            'event_date' => $order->event_date?->toDateString(),
            'event_time' => $order->event_time,
            'event_end_time' => $order->event_end_time,
        ])->values()->all();
    }
}
