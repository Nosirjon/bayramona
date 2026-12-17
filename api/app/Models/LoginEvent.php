<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;

class LoginEvent extends Model
{
    public const METHOD_PASSWORD = 'password';
    public const METHOD_SMS = 'sms';
    public const METHOD_REGISTER = 'register';
    public const METHOD_ADMIN = 'admin';

    protected $fillable = [
        'user_id',
        'token_id',
        'platform',
        'device_name',
        'ip',
        'user_agent',
        'method',
        'locale',
        'logged_out_at',
    ];

    protected function casts(): array
    {
        return [
            'logged_out_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function token(): BelongsTo
    {
        return $this->belongsTo(PersonalAccessToken::class, 'token_id');
    }

    public function isOpen(): bool
    {
        return $this->logged_out_at === null;
    }

    public function platformLabel(): string
    {
        return match ($this->platform) {
            'ios' => 'iOS',
            'android' => 'Android',
            'web' => 'Web',
            default => $this->platform,
        };
    }

    public function methodLabel(): string
    {
        return match ($this->method) {
            self::METHOD_SMS => 'SMS',
            self::METHOD_REGISTER => 'Регистрация',
            self::METHOD_ADMIN => 'Админка',
            default => 'Пароль',
        };
    }

    public function icon(): string
    {
        return $this->platform === 'web' ? 'monitor' : 'smartphone';
    }

    public static function record(
        User $user,
        Request $request,
        string $method,
        string $platform,
        string $deviceName,
        ?int $tokenId = null,
    ): self {
        return $user->loginEvents()->create([
            'token_id' => $tokenId,
            'platform' => $platform,
            'device_name' => $deviceName !== '' ? $deviceName : null,
            'ip' => $request->ip(),
            'user_agent' => Str::limit((string) $request->userAgent(), 250, ''),
            'method' => $method,
            'locale' => app()->getLocale(),
        ]);
    }

    public static function closeToken(?int $tokenId): void
    {
        if (! $tokenId) {
            return;
        }

        static::query()
            ->where('token_id', $tokenId)
            ->whereNull('logged_out_at')
            ->update(['logged_out_at' => now()]);
    }

    public static function closeApiSessions(User $user): void
    {
        $user->loginEvents()
            ->whereNull('logged_out_at')
            ->where('method', '!=', self::METHOD_ADMIN)
            ->update(['logged_out_at' => now()]);
    }

    public static function closeAdminSessions(User $user): void
    {
        $user->loginEvents()
            ->whereNull('logged_out_at')
            ->where('method', self::METHOD_ADMIN)
            ->update(['logged_out_at' => now()]);
    }
}
