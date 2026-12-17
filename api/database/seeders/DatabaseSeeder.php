<?php

namespace Database\Seeders;

use App\Models\User;
use App\Support\Phone;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->user('Администратор', 'admin@bayramona.uz', '+998 90 000 00 01', User::ROLE_ADMIN);

        // Demo logins only for local/testing — never seed into production.
        if (! app()->isProduction()) {
            $this->user('Мадина Каримова', 'client@bayramona.uz', '+998 90 000 00 03', User::ROLE_CLIENT);
            $this->user('Osiyo Grand', 'vendor@bayramona.uz', '+998 71 241 07 68', User::ROLE_VENDOR);
        }

        $this->call(CategorySeeder::class);
        $this->call(EventTypeSeeder::class);
        $this->call(CitySeeder::class);
        $this->call(CatalogSeeder::class);

        if (! app()->isProduction()) {
            $this->call(ReviewSeeder::class);
        }

        $this->call(SubscriptionPlanSeeder::class);
    }

    private function user(string $name, string $email, string $phone, string $role): void
    {
        User::query()->updateOrCreate(
            ['email' => $email],
            [
                'name' => $name,
                'phone' => Phone::format($phone),
                'phone_digits' => Phone::e164($phone),
                'phone_verified_at' => now(),
                'email_verified_at' => now(),
                'password' => 'password',
                'role' => $role,
                'locale' => 'ru',
                'provider' => 'email',
                'is_active' => true,
            ],
        );
    }
}
