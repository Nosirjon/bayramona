<?php

namespace App\Services\VendorCrm;

use App\Models\Order;
use App\Models\Vendor;
use Carbon\Carbon;
use Illuminate\Support\Collection;

/** Orders and money of a period next to the same period before it, by event date. */
class AnalyticsService
{
    public const PERIODS = ['month', 'prev', '3m', 'year', 'all'];

    /**
     * @return array<string, mixed>
     */
    public function summary(Vendor $vendor, string $period): array
    {
        $month = now()->startOfMonth();
        [$current, $previous] = $this->ranges($month, $period);

        $orders = $this->orders($vendor, $current);
        $live = $orders->where('status', '!=', Order::STATUS_CANCELLED);
        $confirmed = $live->where('status', '!=', Order::STATUS_PENDING);
        $pending = $live->where('status', Order::STATUS_PENDING);
        $due = fn (Order $o) => max(0, (int) $o->total_amount - $o->effectivePaidAmount());
        $debtors = $confirmed->filter(fn (Order $o) => $due($o) > 0)->sortBy(fn (Order $o) => $o->event_date->toDateString())->values();

        return [
            'period' => $period,
            'from' => $current ? $current[0]->toDateString() : null,
            'to' => $current ? $current[1]->toDateString() : null,
            'current' => $this->totals($orders),
            'previous' => $previous ? $this->totals($this->orders($vendor, $previous)) : null,
            'money' => [
                'received' => $live->sum(fn (Order $o) => $o->effectivePaidAmount()),
                'expected' => $confirmed->sum($due),
                'uncertain' => $pending->sum($due),
                'expected_count' => $debtors->count(),
                'uncertain_count' => $pending->count(),
            ],
            'debtors' => $debtors->take(5)->map(fn (Order $o) => [
                'id' => $o->id,
                'client_name' => $o->client_name,
                'event_date' => $o->event_date->toDateString(),
                'service_title' => $this->title($o),
                'paid' => $o->effectivePaidAmount(),
                'due' => $due($o),
            ])->all(),
            'chart' => $this->chart($vendor, $period, $month, $live),
            'statuses' => collect(Order::STATUSES)->map(fn (string $status) => [
                'status' => $status,
                'count' => $orders->where('status', $status)->count(),
            ])->all(),
            'services' => $live->groupBy('service_id')->map(fn (Collection $group) => [
                'service_title' => $this->title($group->first()),
                'count' => $group->count(),
                'total' => $group->sum(fn (Order $o) => (int) $o->total_amount),
            ])->sortByDesc('total')->take(6)->values()->all(),
        ];
    }

    /**
     * @return array{0: array{0: Carbon, 1: Carbon}|null, 1: array{0: Carbon, 1: Carbon}|null}
     */
    private function ranges(Carbon $month, string $period): array
    {
        $range = fn (int $from, int $to) => [
            $month->copy()->addMonthsNoOverflow($from)->startOfMonth(),
            $month->copy()->addMonthsNoOverflow($to)->endOfMonth(),
        ];
        $first = 1 - $month->month; // January of this year, counted from the current month

        return match ($period) {
            'month' => [$range(0, 0), $range(-1, -1)],
            'prev' => [$range(-1, -1), $range(-2, -2)],
            '3m' => [$range(-2, 0), $range(-5, -3)],
            'year' => [$range($first, $first + 11), $range($first - 12, $first - 1)],
            default => [null, null],
        };
    }

    /**
     * @param  array{0: Carbon, 1: Carbon}|null  $range
     * @return Collection<int, Order>
     */
    private function orders(Vendor $vendor, ?array $range): Collection
    {
        return Order::query()
            ->with('service:id,title')
            ->where('vendor_id', $vendor->id)
            ->when($range, fn ($q) => $q
                ->whereDate('event_date', '>=', $range[0]->toDateString())
                ->whereDate('event_date', '<=', $range[1]->toDateString()))
            ->get();
    }

    /**
     * @param  Collection<int, Order>  $orders
     * @return array<string, int>
     */
    private function totals(Collection $orders): array
    {
        $live = $orders->where('status', '!=', Order::STATUS_CANCELLED);
        $total = $live->sum(fn (Order $o) => (int) $o->total_amount);
        $accepted = $orders->whereIn('status', [Order::STATUS_CONFIRMED, Order::STATUS_IN_PROGRESS, Order::STATUS_COMPLETED])->count();
        $decided = $orders->where('status', '!=', Order::STATUS_PENDING)->count();

        return [
            'orders' => $orders->count(),
            'live' => $live->count(),
            'total' => $total,
            'paid' => $live->sum(fn (Order $o) => $o->effectivePaidAmount()),
            'average' => $live->count() ? (int) round($total / $live->count()) : 0,
            'accepted' => $accepted,
            'decided' => $decided,
            'accepted_pct' => $decided ? (int) round($accepted / $decided * 100) : 0,
        ];
    }

    /**
     * Weeks inside a month, months for longer periods ("all" shows the last 12 months).
     *
     * @param  Collection<int, Order>  $live
     * @return list<array{from: string, to: string, count: int, total: int}>
     */
    private function chart(Vendor $vendor, string $period, Carbon $month, Collection $live): array
    {
        $parts = [];
        if ($period === 'month' || $period === 'prev') {
            $start = $period === 'prev' ? $month->copy()->subMonthNoOverflow() : $month->copy();
            foreach ([[1, 7], [8, 14], [15, 21], [22, $start->daysInMonth]] as [$a, $b]) {
                $parts[] = [$start->copy()->day($a)->toDateString(), $start->copy()->day($b)->toDateString()];
            }
        } else {
            [$a, $b] = match ($period) {
                '3m' => [-2, 0],
                'year' => [1 - $month->month, 12 - $month->month],
                default => [-11, 0],
            };
            for ($i = $a; $i <= $b; $i++) {
                $m = $month->copy()->addMonthsNoOverflow($i);
                $parts[] = [$m->copy()->startOfMonth()->toDateString(), $m->copy()->endOfMonth()->toDateString()];
            }
        }

        return array_map(function (array $part) use ($live) {
            $inside = $live->filter(fn (Order $o) => $o->event_date->toDateString() >= $part[0] && $o->event_date->toDateString() <= $part[1]);

            return [
                'from' => $part[0],
                'to' => $part[1],
                'count' => $inside->count(),
                'total' => $inside->sum(fn (Order $o) => (int) $o->total_amount),
            ];
        }, $parts);
    }

    /**
     * @return array{ru: string, uz: string, en: string}
     */
    private function title(Order $order): array
    {
        $title = $order->service?->title ?? [];

        return ['ru' => $title['ru'] ?? '', 'uz' => $title['uz'] ?? '', 'en' => $title['en'] ?? ''];
    }
}
