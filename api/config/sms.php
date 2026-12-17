<?php

return [
    'driver' => env('SMS_DRIVER', 'demo'),
    'demo_code' => env('SMS_DEMO_CODE', '123456'),
    'ttl_minutes' => (int) env('SMS_TTL_MINUTES', 10),
    'eskiz' => [
        'login' => env('ESKIZ_LOGIN'),
        'password' => env('ESKIZ_PASSWORD'),
        'from' => env('ESKIZ_FROM', '4546'),
        'callback_url' => env('ESKIZ_CALLBACK_URL', 'https://bayramona.uz/'),
        'auth_url' => env('ESKIZ_AUTH_URL', 'https://notify.eskiz.uz/api/auth/login'),
        'send_url' => env('ESKIZ_SEND_URL', 'https://notify.eskiz.uz/api/message/sms/send'),
    ],
];
