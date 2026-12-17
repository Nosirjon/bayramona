<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class TelegramNotifier
{
    public function notifyOrderCreated(Order $order): bool
    {
        if (! config('telegram.notifications.enabled')) {
            return false;
        }

        $token = (string) config('telegram.bot_token');
        $channel = (string) config('telegram.notifications.order_channel');

        if ($token === '' || $channel === '') {
            Log::warning('Telegram order notification skipped: missing bot token or channel');

            return false;
        }

        try {
            $order->loadMissing(['service', 'vendor', 'user']);

            return $this->sendMessage($token, $channel, $this->formatOrderMessage($order));
        } catch (Throwable $e) {
            Log::error('Telegram order notification failed', [
                'order_id' => $order->id,
                'error' => $e->getMessage(),
            ]);

            return false;
        }
    }

    private function sendMessage(string $token, string $channel, string $message): bool
    {
        $response = Http::timeout(20)->post("https://api.telegram.org/bot{$token}/sendMessage", [
            'chat_id' => $channel,
            'text' => $message,
            'parse_mode' => 'HTML',
            'disable_web_page_preview' => true,
        ]);

        if ($response->successful() && ($response->json('ok') === true)) {
            return true;
        }

        Log::error('Telegram API error', [
            'channel' => $channel,
            'status' => $response->status(),
            'body' => $response->body(),
        ]);

        return false;
    }

    private function formatOrderMessage(Order $order): string
    {
        $lines = [
            '🎉 <b>Новая заявка</b>',
            '',
            '📋 <b>'.$this->e($order->number).'</b>',
            '📌 Источник: '.$this->e($order->sourceLabel()),
        ];

        if ($order->package_code) {
            $lines[] = '📦 Пакет: <b>'.$this->e($order->package_code).'</b>';
        }

        $lines[] = '📅 Создано: '.$order->created_at?->format('d.m.Y H:i');
        $lines[] = '💰 Сумма: <b>'.$this->e($order->amountLabel()).'</b>';
        $lines[] = '📊 Статус: '.$this->e($order->statusLabel());
        $lines[] = '';

        if ($order->vendor) {
            $lines[] = '🏢 <b>Поставщик:</b> '.$this->e($order->vendor->name);
            if ($order->vendor->phone) {
                $lines[] = '📞 '.$this->e($order->vendor->phone);
            }
            $lines[] = '';
        }

        if ($order->service) {
            $lines[] = '🛍 <b>Услуга:</b> '.$this->e($order->service->titleRu());
            if ($order->service->city) {
                $lines[] = '🏙 Город: '.$this->e($order->service->city);
            }
            $lines[] = '';
        }

        $lines[] = '👤 <b>Клиент:</b> '.$this->e($order->client_name);
        $lines[] = '📞 '.$this->e($order->client_phone);
        if ($order->client_email) {
            $lines[] = '📧 '.$this->e($order->client_email);
        }
        $lines[] = $order->user_id ? '🔑 Аккаунт: '.$this->e($order->user?->name ?? 'да') : '🔑 Гостевая заявка';
        $lines[] = '';

        if ($order->event_date) {
            $lines[] = '🗓 <b>Дата события:</b> '.$order->event_date->format('d.m.Y');
        }
        if ($order->event_time) {
            $lines[] = '⏰ Время: '.$this->e($order->event_time);
        }
        if ($order->guest_count) {
            $lines[] = '👥 Гостей: '.$order->guest_count;
        }
        if ($order->hours) {
            $lines[] = '⏱ Часов: '.$order->hours;
        }
        if ($order->days) {
            $lines[] = '📆 Дней: '.$order->days;
        }
        if ($order->quantity && $order->quantity > 1) {
            $lines[] = '🔢 Кол-во: '.$order->quantity;
        }

        if ($order->notes) {
            $lines[] = '';
            $lines[] = '💬 <b>Комментарий:</b>';
            $lines[] = $this->e($order->notes);
        }

        $adminBase = rtrim((string) config('telegram.admin_url'), '/');
        if ($adminBase !== '') {
            $lines[] = '';
            $lines[] = '🔗 <a href="'.$this->e($adminBase.'/ru/orders/'.$order->id).'">Открыть в админке</a>';
            if ($order->package_code) {
                $lines[] = '📦 <a href="'.$this->e($adminBase.'/ru/packages/'.$order->package_code).'">Открыть пакет</a>';
            }
        }

        return implode("\n", $lines);
    }

    private function e(string $value): string
    {
        return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }
}
