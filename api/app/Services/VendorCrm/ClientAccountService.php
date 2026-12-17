<?php

namespace App\Services\VendorCrm;

use App\Models\User;
use App\Models\Vendor;
use App\Support\Phone;
use Illuminate\Support\Str;

class ClientAccountService
{
    /**
     * Find or create a client account for an external/manual booking.
     */
    public function ensureClient(string $name, string $phone, ?string $email = null, ?string $locale = 'ru'): User
    {
        $digits = Phone::e164($phone);
        $formatted = Phone::format($phone);
        // The email comes from the order form, not from the client: it must never open a vendor's cabinet.
        if ($email && Vendor::emailIsTaken($email, $digits)) {
            $email = null;
        }

        $user = User::query()->where('phone_digits', $digits)->first();
        if ($user) {
            $updates = [];
            if (! $user->name && $name) {
                $updates['name'] = trim($name);
            }
            if ($email && ! $user->email) {
                $updates['email'] = $email;
            }
            if ($updates !== []) {
                $user->update($updates);
            }

            return $user->fresh();
        }

        return User::query()->create([
            'name' => trim($name) ?: $formatted,
            'email' => $email ?: null,
            'phone' => $formatted,
            'phone_digits' => $digits,
            'role' => User::ROLE_CLIENT,
            'locale' => $locale ?: 'ru',
            'provider' => 'vendor_crm',
            'is_active' => true,
            'password' => Str::password(32),
        ]);
    }
}
