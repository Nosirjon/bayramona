<?php

namespace App\Services\VendorCrm;

use App\Models\Order;
use App\Models\Vendor;
use Carbon\Carbon;

class OverviewService
{
    /**
     * @return array{
     *   month: string,
     *   previous_month: string,
     *   bookings: array{current: int, previous: int, change_pct: float|null},
     *   revenue: array{current: int, previous: int, change_pct: float|null},
     *   pending_orders: int,
     *   upcoming: list<array<string, mixed>>
     * }
     */
    public function summary(Vendor $vendor, ?Carbon $month = null): array
    {
        $currentStart = ($month ?? now())->copy()->startOfMonth();
        $currentEnd = $currentStart->copy()->endOfMonth();
        $previousStart = $currentStart->copy()->subMonthNoOverflow()->startOfMonth();
        $previousEnd = $previousStart->copy()->endOfMonth();

        $currentBookings = $this->bookingCount($vendor, $currentStart, $currentEnd);
        $previousBookings = $this->bookingCount($vendor, $previousStart, $previousEnd);
        $currentRevenue = $this->revenueSum($vendor, $currentStart, $currentEnd);
        $previousRevenue = $this->revenueSum($vendor, $previousStart, $previousEnd);
        $finance = app(FinanceService::class)->summary($vendor, $currentStart);

        $upcoming = Order::query()
            ->with('service:id,code,slug,title')
            ->where('vendor_id', $vendor->id)
            ->whereIn('status', CalendarService::BUSY_STATUSES)
            ->whereDate('event_date', '>=', now()->toDateString())
            ->orderBy('event_date')
            ->orderBy('event_time')
            ->limit(8)
            ->get()
            ->map(fn (Order $order) => [
                'id' => $order->id,
                'number' => $order->number,
                'status' => $order->status,
                'client_name' => $order->client_name,
                'event_date' => $order->event_date?->format('Y-m-d'),
                'event_time' => $order->event_time,
                'total_amount' => (int) $order->total_amount,
                'amount_paid' => $order->effectivePaidAmount(),
                'service_title' => [
                    'ru' => $order->service?->title['ru'] ?? '',
                    'uz' => $order->service?->title['uz'] ?? '',
                    'en' => $order->service?->title['en'] ?? '',
                ],
            ])
            ->values()
            ->all();

        return [
            'month' => $currentStart->format('Y-m'),
            'previous_month' => $previousStart->format('Y-m'),
            'bookings' => [
                'current' => $currentBookings,
                'previous' => $previousBookings,
                'change_pct' => $this->changePct($currentBookings, $previousBookings),
            ],
            'revenue' => [
                'current' => $currentRevenue,
                'previous' => $previousRevenue,
                'change_pct' => $this->changePct($currentRevenue, $previousRevenue),
            ],
            'collected' => [
                'current' => (int) $finance['collected'],
                'change_pct' => $finance['collected_change_pct'],
            ],
            'profit' => [
                'current' => (int) $finance['profit'],
                'change_pct' => $finance['profit_change_pct'],
            ],
            'expenses' => [
                'current' => (int) $finance['expenses'],
                'change_pct' => $finance['expenses_change_pct'],
            ],
            'pending_orders' => (int) Order::query()
                ->where('vendor_id', $vendor->id)
                ->where('status', Order::STATUS_PENDING)
                ->count(),
            'upcoming' => $upcoming,
        ];
    }

    private function bookingCount(Vendor $vendor, Carbon $from, Carbon $to): int
    {
        return (int) Order::query()
            ->where('vendor_id', $vendor->id)
            ->whereNotIn('status', [Order::STATUS_CANCELLED])
            ->whereBetween('event_date', [$from->toDateString(), $to->toDateString()])
            ->count();
    }

    private function revenueSum(Vendor $vendor, Carbon $from, Carbon $to): int
    {
        return (int) Order::query()
            ->where('vendor_id', $vendor->id)
            ->whereIn('status', [Order::STATUS_CONFIRMED, Order::STATUS_IN_PROGRESS, Order::STATUS_COMPLETED])
            ->whereBetween('event_date', [$from->toDateString(), $to->toDateString()])
            ->sum('total_amount');
    }

    private function changePct(int|float $current, int|float $previous): ?float
    {
        if ((float) $previous === 0.0) {
            return $current > 0 ? 100.0 : null;
        }

        return round((((float) $current - (float) $previous) / (float) $previous) * 100, 1);
    }
}
