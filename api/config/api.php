<?php

return [
    'locales' => ['ru', 'uz', 'en'],
    'default_locale' => env('APP_LOCALE', 'ru'),
    'token_days' => (int) env('API_TOKEN_DAYS', 90),
    'platforms' => ['web', 'ios', 'android'],
    // Fallback only — live list lives in admin → Города (`cities` table).
    'cities' => ['Ташкент', 'Самарканд', 'Бухара', 'Наманган'],
    'service_types' => ['piece', 'daily', 'hourly', 'custom', 'per_guest'],
    'booking_methods' => ['phone', 'form', 'both'],
    'web_url' => rtrim((string) env('WEB_URL', 'http://localhost:3000'), '/'),
];
