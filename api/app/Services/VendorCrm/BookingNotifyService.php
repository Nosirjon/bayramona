<?php

namespace App\Services\VendorCrm;

use App\Models\Order;
use App\Models\Vendor;
use App\Services\SmsSender;
use Illuminate\Support\Facades\Log;
use Throwable;

class BookingNotifyService
{
    public function __construct(private readonly SmsSender $sms)
    {
    }

    public function notifyAdvance(Order $order, Vendor $vendor, int $advanceAmount, bool $accountCreated = false): void
    {
        if ($advanceAmount <= 0 || ! $order->client_phone_digits) {
            return;
        }

        $date = $order->event_date?->format('d.m.Y') ?: '—';
        $amount = number_format($advanceAmount, 0, ',', ' ');
        $vendorName = $vendor->name;
        $extra = $accountCreated
            ? ' Аккаунт Bayramona создан — вход по SMS-коду.'
            : '';

        $message = "Bayramona: аванс {$amount} сум у «{$vendorName}» на {$date}.{$extra}";

        try {
            $this->sms->sendMessage($order->client_phone_digits, $message);
        } catch (Throwable $e) {
            Log::error('crm.advance_sms_failed', [
                'order_id' => $order->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    public function notifyBooking(Order $order, Vendor $vendor, bool $accountCreated = false): void
    {
        if (! $order->client_phone_digits) {
            return;
        }

        $date = $order->event_date?->format('d.m.Y') ?: '—';
        $time = $order->event_time ? ' '.$order->event_time : '';
        $vendorName = $vendor->name;
        $extra = $accountCreated
            ? ' Аккаунт Bayramona создан — вход по SMS-коду.'
            : '';

        $message = "Bayramona: бронь у «{$vendorName}» на {$date}{$time}.{$extra}";

        try {
            $this->sms->sendMessage($order->client_phone_digits, $message);
        } catch (Throwable $e) {
            Log::error('crm.booking_sms_failed', [
                'order_id' => $order->id,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
