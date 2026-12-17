<?php

namespace App\Providers;

use App\Support\Phone;
use Carbon\Carbon;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Carbon::setLocale(config('app.locale', 'ru'));

        RateLimiter::for('sms-send', function (Request $request) {
            $phone = Phone::e164((string) $request->input('phone', '')) ?: $request->ip();

            return [
                Limit::perMinutes(10, 3)->by('sms-phone:'.$phone),
                Limit::perMinute(8)->by('sms-ip:'.$request->ip()),
            ];
        });

        RateLimiter::for('auth-login', function (Request $request) {
            return Limit::perMinute(10)->by($request->ip());
        });

        RateLimiter::for('service-view', function (Request $request) {
            return Limit::perMinute(30)->by($request->ip());
        });

        RateLimiter::for('bookings', function (Request $request) {
            return Limit::perMinute(8)->by($request->ip());
        });

        // Invitation photo/music uploads: enough for editing, not for using us as free hosting.
        RateLimiter::for('uploads', function (Request $request) {
            $key = 'uploads:'.($request->user()?->id ?? $request->ip());

            return [
                Limit::perMinute(15)->by($key),
                Limit::perDay(150)->by($key),
            ];
        });
    }
}
