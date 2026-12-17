<?php

namespace App\Models;

use App\Support\Phone;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    public const ROLE_CLIENT = 'client';
    public const ROLE_VENDOR = 'vendor';
    public const ROLE_ADMIN = 'admin';

    protected $fillable = [
        'name',
        'email',
        'phone',
        'phone_digits',
        'phone_verified_at',
        'password',
        'role',
        'locale',
        'provider',
        'is_active',
        'email_verified_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'phone_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
        ];
    }

    public function isAdmin(): bool
    {
        return $this->role === self::ROLE_ADMIN;
    }

    public function loginEvents(): HasMany
    {
        return $this->hasMany(LoginEvent::class)->latest();
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function matchedVendor(): ?Vendor
    {
        return $this->role === self::ROLE_VENDOR
            ? Vendor::ensureForUser($this)
            : Vendor::forUser($this);
    }

    /**
     * @return list<string>
     */
    public function tokenAbilities(): array
    {
        return match ($this->role) {
            self::ROLE_ADMIN => ['admin', 'catalog', 'orders'],
            self::ROLE_VENDOR => ['vendor', 'catalog', 'orders'],
            default => ['client', 'catalog', 'orders'],
        };
    }

    public function toApi(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email ?? '',
            'phone' => $this->phone ?? '',
            'role' => $this->role,
            'locale' => $this->locale ?: 'ru',
            'provider' => $this->provider,
            'is_active' => (bool) $this->is_active,
            'avatar_url' => null,
            'vendor_id' => $this->matchedVendor()?->code,
        ];
    }

    public static function findByLogin(string $identifier): ?self
    {
        $value = trim($identifier);

        if (str_contains($value, '@')) {
            return static::query()->whereRaw('lower(email) = ?', [mb_strtolower($value)])->first();
        }

        if (! Phone::isValid($value)) {
            return null;
        }

        return static::query()->where('phone_digits', Phone::e164($value))->first();
    }
}
