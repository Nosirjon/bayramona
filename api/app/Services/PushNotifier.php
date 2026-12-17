<?php

namespace App\Services;

use App\Models\Order;
use App\Models\PushDevice;
use App\Models\User;
use App\Models\Vendor;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

/**
 * Order notifications on the vendor's phone, through Firebase Cloud Messaging.
 *
 * The text passes through Google and shows on a locked screen, so it never carries the
 * client's name or phone: only the service and the date.
 */
class PushNotifier
{
    public const NEW_ORDER = 'new';

    public const CANCELLED = 'cancelled';

    /** Sends once the client has got the answer: a slow Firebase must not slow down an order. */
    public function later(Order $order, string $event): void
    {
        if (! $this->credentials()) {
            return;
        }

        app()->terminating(function () use ($order, $event) {
            try {
                $this->send($order, $event);
            } catch (Throwable $e) {
                Log::error('Push notification failed', ['order_id' => $order->id, 'error' => $e->getMessage()]);
            }
        });
    }

    public function send(Order $order, string $event): void
    {
        $order->loadMissing(['service', 'vendor']);
        if (! $order->vendor || ! $this->credentials()) {
            return;
        }

        foreach ($this->devicesOf($order->vendor) as $device) {
            try {
                $this->sendTo($device, $order, $event);
            } catch (Throwable $e) {
                Log::error('Push notification failed', ['order_id' => $order->id, 'device_id' => $device->id, 'error' => $e->getMessage()]);
            }
        }
    }

    /**
     * Phones signed in to this vendor's cabinet right now.
     *
     * @return Collection<int, PushDevice>
     */
    private function devicesOf(Vendor $vendor): Collection
    {
        return PushDevice::query()
            ->whereHas('user', fn ($query) => $query->where('role', User::ROLE_VENDOR)->where('is_active', true))
            ->whereHas('accessToken', fn ($query) => $query->whereNull('expires_at')->orWhere('expires_at', '>', now()))
            ->with('user')
            ->get()
            // The same rule that opens the cabinet decides who gets its notifications.
            ->filter(fn (PushDevice $device) => $vendor->isRunBy($device->user) && Vendor::forUser($device->user)?->id === $vendor->id)
            ->values();
    }

    private function sendTo(PushDevice $device, Order $order, string $event): void
    {
        $key = $this->credentials();
        $title = (array) ($order->service?->title ?? []);
        $when = trim(($order->event_date?->format('d.m.Y') ?? '').($order->event_time ? ', '.substr((string) $order->event_time, 0, 5) : ''), ', ');
        $body = implode(' · ', array_filter([$title[$device->locale] ?? $order->service?->titleRu(), $when]));

        $response = Http::withToken($this->accessToken())->timeout(10)->post(
            "https://fcm.googleapis.com/v1/projects/{$key['project_id']}/messages:send",
            ['message' => [
                'token' => $device->token,
                'notification' => ['title' => __("push.{$event}", [], $device->locale), 'body' => $body],
                'data' => ['order_id' => (string) $order->id],
                'android' => ['priority' => 'HIGH', 'ttl' => '86400s', 'notification' => ['channel_id' => 'orders', 'sound' => 'default']],
                'apns' => ['headers' => ['apns-priority' => '10'], 'payload' => ['aps' => ['sound' => 'default']]],
            ]],
        );

        if ($response->successful()) {
            return;
        }
        $codes = array_column((array) $response->json('error.details', []), 'errorCode');
        // The app was removed from this phone.
        if (in_array('UNREGISTERED', $codes, true)) {
            $device->delete();

            return;
        }
        if ($response->status() === 401) {
            Cache::forget($this->cacheKey());
        }
        Log::error('Firebase refused a notification', ['device_id' => $device->id, 'status' => $response->status(), 'error' => $response->json('error.message')]);
    }

    /** Google gives an hour-long pass in exchange for a request signed with the project's key. */
    private function accessToken(): string
    {
        return Cache::remember($this->cacheKey(), now()->addMinutes(50), function () {
            $key = $this->credentials();
            $encode = fn (string $value) => rtrim(strtr(base64_encode($value), '+/', '-_'), '=');
            $unsigned = $encode(json_encode(['alg' => 'RS256', 'typ' => 'JWT'])).'.'.$encode(json_encode([
                'iss' => $key['client_email'],
                'scope' => 'https://www.googleapis.com/auth/firebase.messaging',
                'aud' => 'https://oauth2.googleapis.com/token',
                'iat' => time(),
                'exp' => time() + 3600,
            ], JSON_UNESCAPED_SLASHES));
            if (! openssl_sign($unsigned, $signature, $key['private_key'], OPENSSL_ALGO_SHA256)) {
                throw new RuntimeException('The Firebase key cannot sign');
            }

            return Http::asForm()->timeout(10)->post('https://oauth2.googleapis.com/token', [
                'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
                'assertion' => $unsigned.'.'.$encode($signature),
            ])->throw()->json('access_token') ?? throw new RuntimeException('Google gave no access token');
        });
    }

    private function cacheKey(): string
    {
        return 'firebase-access-'.md5((string) ($this->credentials()['client_email'] ?? ''));
    }

    /** @return array{project_id: string, client_email: string, private_key: string}|null */
    private function credentials(): ?array
    {
        $file = (string) config('push.credentials', storage_path('app/private/firebase.json'));
        $key = is_readable($file) && is_file($file) ? json_decode((string) file_get_contents($file), true) : null;

        return isset($key['project_id'], $key['client_email'], $key['private_key']) ? $key : null;
    }
}
