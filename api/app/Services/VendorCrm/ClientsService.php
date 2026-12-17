<?php

namespace App\Services\VendorCrm;

use App\Models\Order;
use App\Models\Vendor;

class ClientsService
{
    /**
     * @return list<array<string, mixed>>
     */
    public function list(Vendor $vendor): array
    {
        $rows = Order::query()
            ->where('vendor_id', $vendor->id)
            ->whereNotNull('client_phone_digits')
            ->where('client_phone_digits', '!=', '')
            ->orderByDesc('event_date')
            ->get([
                'id',
                'client_name',
                'client_phone',
                'client_phone_digits',
                'client_email',
                'event_date',
                'status',
                'payment_status',
                'total_amount',
                'amount_paid',
            ]);

        $grouped = [];
        foreach ($rows as $order) {
            $key = (string) $order->client_phone_digits;
            if (! isset($grouped[$key])) {
                $grouped[$key] = [
                    'phone_digits' => $key,
                    'name' => $order->client_name,
                    'phone' => $order->client_phone,
                    'email' => $order->client_email,
                    'orders_count' => 0,
                    'active_orders' => 0,
                    'last_event_date' => null,
                    'total_billed' => 0,
                    'total_paid' => 0,
                    'total_due' => 0,
                ];
            }

            $grouped[$key]['orders_count']++;
            if (in_array($order->status, CalendarService::BUSY_STATUSES, true)) {
                $grouped[$key]['active_orders']++;
            }
            if (! $grouped[$key]['last_event_date'] && $order->event_date) {
                $grouped[$key]['last_event_date'] = $order->event_date->format('Y-m-d');
            }
            if ($order->client_name && strlen($order->client_name) > strlen((string) $grouped[$key]['name'])) {
                $grouped[$key]['name'] = $order->client_name;
            }
            if ($order->client_email && ! $grouped[$key]['email']) {
                $grouped[$key]['email'] = $order->client_email;
            }

            if ($order->status !== Order::STATUS_CANCELLED) {
                $billed = (int) $order->total_amount;
                $paid = min($billed, max(0, (int) $order->amount_paid));
                if ($order->payment_status === Order::PAYMENT_PAID && $paid === 0) {
                    $paid = $billed;
                }
                $grouped[$key]['total_billed'] += $billed;
                $grouped[$key]['total_paid'] += $paid;
                $grouped[$key]['total_due'] += max(0, $billed - $paid);
            }
        }

        return collect($grouped)
            ->sortByDesc('last_event_date')
            ->values()
            ->all();
    }
}
