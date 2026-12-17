<?php

/*
 * CRM profiles: how the vendor CRM behaves for a line of business.
 *
 * The CRM core (orders, clients, calendar, payments, expenses) is the same for everyone.
 * A profile only describes the differences as data:
 *   - noun:            what an order is called ("съёмка", "банкет") in the vendor's cabinet;
 *   - calendar_mode:   single (one order a day), multi (many a day), capacity (N a day);
 *   - core_fields:     which built-in order fields to ask for (time, guests, hours, days, quantity);
 *   - stages:          the sales funnel; every stage maps onto a core status
 *                      (pending / confirmed / in_progress / completed / cancelled), so finance,
 *                      the calendar and notifications keep working unchanged;
 *   - fields:          extra request fields stored in orders.details (text, textarea, number,
 *                      select, date, bool);
 *   - categories:      service categories (by code) that use the profile by default.
 *
 * Rows are seeded into `crm_profiles` on first use and edited in the admin after that;
 * a profile added here appears in the admin by itself.
 */

$t = fn (string $ru, string $uz, string $en) => ['ru' => $ru, 'uz' => $uz, 'en' => $en];

$stage = fn (string $code, string $status, string $ru, string $uz, string $en) => [
    'code' => $code,
    'status' => $status,
    'name' => $t($ru, $uz, $en),
];

$field = fn (string $key, string $type, string $ru, string $uz, string $en, array $extra = []) => array_merge([
    'key' => $key,
    'type' => $type,
    'label' => $t($ru, $uz, $en),
    'required' => false,
], $extra);

$lost = $stage('lost', 'cancelled', 'Отказ', 'Rad etildi', 'Lost');

return [
    'calendar_modes' => [
        'single' => 'Одна бронь в день (ведущий, фотограф)',
        'multi' => 'Несколько броней в день (салон, доставка)',
        'capacity' => 'Ограниченное число в день (залы: N банкетов)',
    ],

    'core_fields' => [
        'time' => 'Время',
        'guests' => 'Гости',
        'hours' => 'Часы',
        'days' => 'Дни',
        'quantity' => 'Количество',
    ],

    'field_types' => [
        'text' => 'Строка',
        'textarea' => 'Текст',
        'number' => 'Число',
        'select' => 'Выбор из списка',
        'date' => 'Дата',
        'bool' => 'Да / нет',
    ],

    'profiles' => [
        'general' => [
            'name' => $t('Общий', 'Umumiy', 'General'),
            'noun' => $t('Заявка', 'So‘rov', 'Request'),
            'calendar_mode' => 'multi',
            'capacity_per_day' => null,
            'core_fields' => ['time', 'guests'],
            'stages' => [
                $stage('new', 'pending', 'Новая', 'Yangi', 'New'),
                $stage('confirmed', 'confirmed', 'Подтверждена', 'Tasdiqlandi', 'Confirmed'),
                $stage('in_progress', 'in_progress', 'В работе', 'Jarayonda', 'In progress'),
                $stage('done', 'completed', 'Выполнена', 'Bajarildi', 'Done'),
                $lost,
            ],
            'fields' => [],
            'categories' => [],
        ],

        'venue' => [
            'name' => $t('Площадки и кейтеринг', 'Maydonlar va keytering', 'Venues & catering'),
            'noun' => $t('Банкет', 'Ziyofat', 'Banquet'),
            'calendar_mode' => 'capacity',
            'capacity_per_day' => 2,
            'core_fields' => ['time', 'guests'],
            'stages' => [
                $stage('inquiry', 'pending', 'Заявка', 'So‘rov', 'Inquiry'),
                $stage('tasting', 'pending', 'Дегустация', 'Degustatsiya', 'Tasting'),
                $stage('contract', 'confirmed', 'Договор и аванс', 'Shartnoma va avans', 'Contract & deposit'),
                $stage('event', 'in_progress', 'Банкет', 'Ziyofat', 'Banquet day'),
                $stage('done', 'completed', 'Проведён', 'O‘tkazildi', 'Held'),
                $lost,
            ],
            'fields' => [
                $field('hall', 'text', 'Зал', 'Zal', 'Hall'),
                $field('menu', 'textarea', 'Меню и пожелания', 'Menyu va istaklar', 'Menu & wishes'),
                $field('tasting_at', 'date', 'Дата дегустации', 'Degustatsiya sanasi', 'Tasting date'),
            ],
            'categories' => ['c1', 'c4'],
        ],

        'photo' => [
            'name' => $t('Фото и видео', 'Foto va video', 'Photo & video'),
            'noun' => $t('Съёмка', 'Suratga olish', 'Shoot'),
            'calendar_mode' => 'single',
            'capacity_per_day' => null,
            'core_fields' => ['time', 'hours'],
            'stages' => [
                $stage('inquiry', 'pending', 'Заявка', 'So‘rov', 'Inquiry'),
                $stage('deposit', 'confirmed', 'Предоплата', 'Oldindan to‘lov', 'Deposit paid'),
                $stage('shoot', 'in_progress', 'Съёмка', 'Suratga olish', 'Shoot'),
                $stage('editing', 'in_progress', 'Обработка', 'Qayta ishlash', 'Editing'),
                $stage('delivered', 'completed', 'Отдано клиенту', 'Mijozga topshirildi', 'Delivered'),
                $lost,
            ],
            'fields' => [
                $field('shoot_type', 'select', 'Вид съёмки', 'Suratga olish turi', 'Shoot type', [
                    'options' => [
                        ['value' => 'wedding', 'label' => $t('Свадьба', 'To‘y', 'Wedding')],
                        ['value' => 'lovestory', 'label' => $t('Love story', 'Love story', 'Love story')],
                        ['value' => 'event', 'label' => $t('Репортаж', 'Reportaj', 'Event')],
                        ['value' => 'studio', 'label' => $t('Студия', 'Studiya', 'Studio')],
                    ],
                ]),
                $field('location', 'text', 'Локация', 'Joy', 'Location'),
                $field('deliver_by', 'date', 'Срок отдачи материалов', 'Topshirish muddati', 'Delivery deadline'),
            ],
            'categories' => ['c2', 'c7'],
        ],

        'host' => [
            'name' => $t('Ведущие, артисты, DJ', 'Boshlovchilar, artistlar, DJ', 'Hosts, artists, DJs'),
            'noun' => $t('Выступление', 'Chiqish', 'Performance'),
            'calendar_mode' => 'single',
            'capacity_per_day' => null,
            'core_fields' => ['time', 'hours', 'guests'],
            'stages' => [
                $stage('inquiry', 'pending', 'Заявка', 'So‘rov', 'Inquiry'),
                $stage('deposit', 'confirmed', 'Предоплата', 'Oldindan to‘lov', 'Deposit paid'),
                $stage('show', 'in_progress', 'Выступление', 'Chiqish', 'Performance'),
                $stage('done', 'completed', 'Завершено', 'Yakunlandi', 'Done'),
                $lost,
            ],
            'fields' => [
                $field('venue', 'text', 'Площадка', 'Maydon', 'Venue'),
                $field('program', 'textarea', 'Программа и пожелания', 'Dastur va istaklar', 'Programme & wishes'),
            ],
            'categories' => ['c8', 'c10', 'c15'],
        ],

        'beauty' => [
            'name' => $t('Красота и наряды', 'Go‘zallik va liboslar', 'Beauty & attire'),
            'noun' => $t('Запись', 'Yozilish', 'Appointment'),
            'calendar_mode' => 'multi',
            'capacity_per_day' => null,
            'core_fields' => ['time', 'hours'],
            'stages' => [
                $stage('inquiry', 'pending', 'Заявка', 'So‘rov', 'Inquiry'),
                $stage('trial', 'confirmed', 'Проба / примерка', 'Sinov / o‘lchash', 'Trial / fitting'),
                $stage('appointment', 'in_progress', 'Запись', 'Yozilish', 'Appointment'),
                $stage('done', 'completed', 'Оказано', 'Ko‘rsatildi', 'Done'),
                $lost,
            ],
            'fields' => [
                $field('trial_at', 'date', 'Дата пробы', 'Sinov sanasi', 'Trial date'),
                $field('wishes', 'textarea', 'Пожелания', 'Istaklar', 'Wishes'),
            ],
            'categories' => ['c23', 'c17', 'c18'],
        ],

        'decor' => [
            'name' => $t('Декор, цветы, торты, полиграфия', 'Dekor, gullar, tortlar, poligrafiya', 'Decor, flowers, cakes, print'),
            'noun' => $t('Заказ', 'Buyurtma', 'Order'),
            'calendar_mode' => 'multi',
            'capacity_per_day' => null,
            'core_fields' => ['time', 'quantity'],
            'stages' => [
                $stage('inquiry', 'pending', 'Заявка', 'So‘rov', 'Inquiry'),
                $stage('confirmed', 'confirmed', 'Подтверждён', 'Tasdiqlandi', 'Confirmed'),
                $stage('making', 'in_progress', 'В работе', 'Tayyorlanmoqda', 'In the making'),
                $stage('delivered', 'completed', 'Доставлен', 'Yetkazildi', 'Delivered'),
                $lost,
            ],
            'fields' => [
                $field('description', 'textarea', 'Что нужно', 'Nima kerak', 'What is needed'),
                $field('delivery_address', 'text', 'Адрес доставки', 'Yetkazib berish manzili', 'Delivery address'),
                $field('delivery_time', 'text', 'Время доставки', 'Yetkazib berish vaqti', 'Delivery time'),
            ],
            'categories' => ['c24', 'c27', 'c14', 'c32'],
        ],

        'transport' => [
            'name' => $t('Авто и трансфер', 'Avto va transfer', 'Cars & transfer'),
            'noun' => $t('Поездка', 'Safar', 'Ride'),
            'calendar_mode' => 'multi',
            'capacity_per_day' => null,
            'core_fields' => ['time', 'hours', 'quantity'],
            'stages' => [
                $stage('inquiry', 'pending', 'Заявка', 'So‘rov', 'Inquiry'),
                $stage('confirmed', 'confirmed', 'Подтверждена', 'Tasdiqlandi', 'Confirmed'),
                $stage('ride', 'in_progress', 'Поездка', 'Safar', 'Ride'),
                $stage('done', 'completed', 'Завершена', 'Yakunlandi', 'Done'),
                $lost,
            ],
            'fields' => [
                $field('route', 'text', 'Маршрут', 'Marshrut', 'Route'),
                $field('pickup_address', 'text', 'Адрес подачи', 'Mijozni olib ketish manzili', 'Pick-up address'),
            ],
            'categories' => ['c11'],
        ],

        'planner' => [
            'name' => $t('Организаторы', 'Tashkilotchilar', 'Planners'),
            'noun' => $t('Проект', 'Loyiha', 'Project'),
            'calendar_mode' => 'multi',
            'capacity_per_day' => null,
            'core_fields' => ['time', 'guests'],
            'stages' => [
                $stage('inquiry', 'pending', 'Заявка', 'So‘rov', 'Inquiry'),
                $stage('meeting', 'pending', 'Встреча', 'Uchrashuv', 'Meeting'),
                $stage('contract', 'confirmed', 'Договор', 'Shartnoma', 'Contract'),
                $stage('preparation', 'in_progress', 'Подготовка', 'Tayyorgarlik', 'Preparation'),
                $stage('done', 'completed', 'Проведено', 'O‘tkazildi', 'Held'),
                $lost,
            ],
            'fields' => [
                $field('budget', 'number', 'Бюджет, сум', 'Byudjet, so‘m', 'Budget'),
                $field('venue', 'text', 'Площадка', 'Maydon', 'Venue'),
                $field('concept', 'textarea', 'Концепция и пожелания', 'Konsepsiya va istaklar', 'Concept & wishes'),
            ],
            'categories' => ['c28'],
        ],
    ],
];
