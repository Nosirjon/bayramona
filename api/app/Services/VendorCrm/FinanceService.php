<?php

namespace App\Services\VendorCrm;

use App\Models\Order;
use App\Models\Vendor;
use App\Models\VendorExpense;
use Carbon\Carbon;

class FinanceService
{
    /**
     * @return array<string, mixed>
     */
    public function summary(Vendor $vendor, ?Carbon $month = null): array
    {
        $currentStart = ($month ?? now())->copy()->startOfMonth();
        $currentEnd = $currentStart->copy()->endOfMonth();
        $previousStart = $currentStart->copy()->subMonthNoOverflow()->startOfMonth();
        $previousEnd = $previousStart->copy()->endOfMonth();

        $current = $this->monthTotals($vendor, $currentStart, $currentEnd);
        $previous = $this->monthTotals($vendor, $previousStart, $previousEnd);

        $orders = Order::query()
            ->with('service:id,code,slug,title,service_type')
            ->where('vendor_id', $vendor->id)
            ->where('status', '!=', Order::STATUS_CANCELLED)
            ->whereBetween('event_date', [$currentStart->toDateString(), $currentEnd->toDateString()])
            ->orderBy('event_date')
            ->get();

        $byPayment = [
            Order::PAYMENT_UNPAID => 0,
            Order::PAYMENT_PARTIAL => 0,
            Order::PAYMENT_PAID => 0,
        ];
        $byService = [];
        $advances = [];

        foreach ($orders as $order) {
            $total = (int) $order->total_amount;
            $paid = $this->paidAmount($order);
            $byPayment[$order->payment_status] = ($byPayment[$order->payment_status] ?? 0) + $total;

            $slug = $order->service?->slug ?: 'other';
            if (! isset($byService[$slug])) {
                $byService[$slug] = [
                    'service_slug' => $slug,
                    'service_title' => [
                        'ru' => $order->service?->title['ru'] ?? '',
                        'uz' => $order->service?->title['uz'] ?? '',
                        'en' => $order->service?->title['en'] ?? '',
                    ],
                    'orders_count' => 0,
                    'billed' => 0,
                    'collected' => 0,
                    'outstanding' => 0,
                ];
            }
            $byService[$slug]['orders_count']++;
            $byService[$slug]['billed'] += $total;
            $byService[$slug]['collected'] += $paid;
            $byService[$slug]['outstanding'] += max(0, $total - $paid);

            if ($paid > 0) {
                $advances[] = [
                    'id' => $order->id,
                    'number' => $order->number,
                    'client_name' => $order->client_name,
                    'client_phone' => $order->client_phone,
                    'event_date' => $order->event_date?->format('Y-m-d'),
                    'event_time' => $order->event_time,
                    'amount_paid' => $paid,
                    'total_amount' => $total,
                    'amount_due' => max(0, $total - $paid),
                    'service_title' => [
                        'ru' => $order->service?->title['ru'] ?? '',
                        'uz' => $order->service?->title['uz'] ?? '',
                        'en' => $order->service?->title['en'] ?? '',
                    ],
                ];
            }
        }

        $expenses = VendorExpense::query()
            ->where('vendor_id', $vendor->id)
            ->whereBetween('date', [$currentStart->toDateString(), $currentEnd->toDateString()])
            ->orderByDesc('date')
            ->get()
            ->map->toApi()
            ->values()
            ->all();

        $staffExpenses = (int) collect($expenses)->where('category', VendorExpense::CATEGORY_STAFF)->sum('amount');

        $open = Order::query()
            ->with('service:id,slug,title')
            ->where('vendor_id', $vendor->id)
            ->where('status', '!=', Order::STATUS_CANCELLED)
            ->whereIn('payment_status', [Order::PAYMENT_UNPAID, Order::PAYMENT_PARTIAL])
            ->orderBy('event_date')
            ->limit(20)
            ->get()
            ->map(fn (Order $order) => [
                'id' => $order->id,
                'number' => $order->number,
                'client_name' => $order->client_name,
                'client_phone' => $order->client_phone,
                'event_date' => $order->event_date?->format('Y-m-d'),
                'status' => $order->status,
                'payment_status' => $order->payment_status,
                'total_amount' => (int) $order->total_amount,
                'amount_paid' => $this->paidAmount($order),
                'amount_due' => max(0, (int) $order->total_amount - $this->paidAmount($order)),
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
            'billed' => $current['billed'],
            'collected' => $current['collected'],
            'outstanding' => $current['outstanding'],
            'expenses' => $current['expenses'],
            'staff_expenses' => $staffExpenses,
            'profit' => $current['profit'],
            'orders_count' => $orders->count(),
            'collected_change_pct' => $this->changePct($current['collected'], $previous['collected']),
            'profit_change_pct' => $this->changePct($current['profit'], $previous['profit']),
            'expenses_change_pct' => $this->changePct($current['expenses'], $previous['expenses']),
            'by_payment' => $byPayment,
            'by_service' => array_values($byService),
            'open_invoices' => $open,
            'advances' => $advances,
            'expense_items' => $expenses,
        ];
    }

    /**
     * @return array{billed: int, collected: int, outstanding: int, expenses: int, profit: int}
     */
    private function monthTotals(Vendor $vendor, Carbon $from, Carbon $to): array
    {
        $orders = Order::query()
            ->where('vendor_id', $vendor->id)
            ->where('status', '!=', Order::STATUS_CANCELLED)
            ->whereBetween('event_date', [$from->toDateString(), $to->toDateString()])
            ->get(['total_amount', 'amount_paid', 'payment_status']);

        $billed = 0;
        $collected = 0;
        foreach ($orders as $order) {
            $total = (int) $order->total_amount;
            $paid = $this->paidAmount($order);
            $billed += $total;
            $collected += $paid;
        }

        $expenses = (int) VendorExpense::query()
            ->where('vendor_id', $vendor->id)
            ->whereBetween('date', [$from->toDateString(), $to->toDateString()])
            ->sum('amount');

        return [
            'billed' => $billed,
            'collected' => $collected,
            'outstanding' => max(0, $billed - $collected),
            'expenses' => $expenses,
            'profit' => $collected - $expenses,
        ];
    }

    private function paidAmount(Order $order): int
    {
        $total = max(0, (int) $order->total_amount);
        $paid = max(0, (int) $order->amount_paid);
        if ($order->payment_status === Order::PAYMENT_PAID && $paid === 0) {
            return $total;
        }

        return min($paid, $total);
    }

    private function changePct(int|float $current, int|float $previous): ?float
    {
        if ((float) $previous === 0.0) {
            return $current != 0 ? 100.0 : null;
        }

        return round((((float) $current - (float) $previous) / abs((float) $previous)) * 100, 1);
    }
}
