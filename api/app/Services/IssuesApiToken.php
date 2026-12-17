<?php

namespace App\Services;

use App\Models\LoginEvent;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class IssuesApiToken
{
    /**
     * @return array{token: string, token_type: string, expires_at: string}
     */
    public function issue(User $user, Request $request, string $method = LoginEvent::METHOD_PASSWORD): array
    {
        $platform = $this->platform($request);
        $device = $this->deviceName($request, $platform);
        $days = (int) config('api.token_days', 90);
        $expiresAt = now()->addDays($days);

        $newToken = $user->createToken(
            $platform.': '.$device,
            $user->tokenAbilities(),
            $expiresAt,
        );

        LoginEvent::record(
            $user,
            $request,
            $method,
            $platform,
            $device,
            $newToken->accessToken->id,
        );

        return [
            'token' => $newToken->plainTextToken,
            'token_type' => 'Bearer',
            'expires_at' => $expiresAt->toAtomString(),
        ];
    }

    public function platform(Request $request): string
    {
        $value = strtolower((string) ($request->input('platform') ?: $request->header('X-Client', 'web')));
        $allowed = config('api.platforms', ['web', 'ios', 'android']);

        return in_array($value, $allowed, true) ? $value : 'web';
    }

    public function deviceName(Request $request, ?string $platform = null): string
    {
        $named = trim((string) $request->input('device_name'));
        if ($named !== '') {
            return Str::limit($named, 80, '');
        }

        $guessed = $this->guessDevice((string) $request->userAgent(), $platform);

        return Str::limit($guessed, 80, '');
    }

    private function guessDevice(string $ua, ?string $platform): string
    {
        return match (true) {
            str_contains($ua, 'iPhone') => 'iPhone',
            str_contains($ua, 'iPad') => 'iPad',
            str_contains($ua, 'Android') => 'Android',
            str_contains($ua, 'Macintosh') => 'Mac',
            str_contains($ua, 'Windows') => 'Windows',
            str_contains($ua, 'Linux') => 'Linux',
            default => $platform ?: 'web',
        };
    }
}
