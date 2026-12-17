<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SmsSender
{
    public function generateCode(): string
    {
        if ($this->driver() === 'demo') {
            return (string) config('sms.demo_code', '123456');
        }

        return str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    }

    public function send(string $phoneE164, string $code): bool
    {
        $message = "Ваш код для входа в систему Bayramona - {$code}";

        return $this->sendMessage($phoneE164, $message);
    }

    public function sendMessage(string $phoneE164, string $message): bool
    {
        $digits = preg_replace('/\D+/', '', $phoneE164) ?: $phoneE164;

        return match ($this->driver()) {
            'eskiz' => $this->sendViaEskiz($digits, $message),
            'log' => $this->sendViaLog($digits, $message),
            default => true,
        };
    }

    private function driver(): string
    {
        return (string) config('sms.driver', 'demo');
    }

    private function sendViaLog(string $phoneE164, string $message): bool
    {
        Log::info('sms.log', [
            'phone' => $this->mask($phoneE164),
            'message' => $message,
        ]);

        return true;
    }

    private function sendViaEskiz(string $phoneE164, string $message): bool
    {
        $token = $this->eskizToken();
        if ($token === null) {
            return false;
        }

        $response = Http::withToken($token)
            ->timeout(30)
            ->acceptJson()
            ->post((string) config('sms.eskiz.send_url'), [
                'mobile_phone' => $phoneE164,
                'message' => $message,
                'from' => (string) config('sms.eskiz.from', '4546'),
                'callback_url' => (string) config('sms.eskiz.callback_url'),
            ]);

        if ($response->successful()) {
            Log::info('sms.eskiz.sent', ['phone' => $this->mask($phoneE164)]);

            return true;
        }

        if ($response->status() === 401) {
            Cache::forget('sms.eskiz.token');
            $token = $this->eskizToken(force: true);
            if ($token) {
                $retry = Http::withToken($token)
                    ->timeout(30)
                    ->acceptJson()
                    ->post((string) config('sms.eskiz.send_url'), [
                        'mobile_phone' => $phoneE164,
                        'message' => $message,
                        'from' => (string) config('sms.eskiz.from', '4546'),
                        'callback_url' => (string) config('sms.eskiz.callback_url'),
                    ]);
                if ($retry->successful()) {
                    return true;
                }
            }
        }

        Log::error('sms.eskiz.failed', [
            'phone' => $this->mask($phoneE164),
            'status' => $response->status(),
        ]);

        return false;
    }

    private function eskizToken(bool $force = false): ?string
    {
        if (! $force) {
            $cached = Cache::get('sms.eskiz.token');
            if (is_string($cached) && $cached !== '') {
                return $cached;
            }
        }

        $login = (string) config('sms.eskiz.login');
        $password = (string) config('sms.eskiz.password');
        if ($login === '' || $password === '') {
            Log::error('sms.eskiz.config_missing');

            return null;
        }

        $response = Http::timeout(30)
            ->acceptJson()
            ->post((string) config('sms.eskiz.auth_url'), [
                'email' => $login,
                'password' => $password,
            ]);

        $token = $response->json('data.token');
        if (! $response->successful() || ! is_string($token) || $token === '') {
            Log::error('sms.eskiz.auth_failed', ['status' => $response->status()]);

            return null;
        }

        Cache::put('sms.eskiz.token', $token, now()->addHours(12));

        return $token;
    }

    private function mask(string $phoneE164): string
    {
        return strlen($phoneE164) < 4 ? '****' : '****'.substr($phoneE164, -4);
    }
}
