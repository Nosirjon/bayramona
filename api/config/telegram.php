<?php

return [
    'bot_token' => env('TELEGRAM_BOT_TOKEN'),

    'admin_url' => env('ADMIN_URL', env('APP_URL')),

    'notifications' => [
        'enabled' => (bool) env('TELEGRAM_NOTIFICATIONS_ENABLED', false),
        'order_channel' => env('TELEGRAM_ORDER_CHANNEL'),
    ],
];
