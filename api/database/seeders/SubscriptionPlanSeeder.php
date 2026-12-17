<?php

namespace Database\Seeders;

use App\Models\SubscriptionPlan;
use Illuminate\Database\Seeder;

class SubscriptionPlanSeeder extends Seeder
{
    public function run(): void
    {
        $plans = [
            // Кабинет
            [
                'name' => 'Пробный 3 дня',
                'slug' => 'trial-3',
                'type' => SubscriptionPlan::TYPE_ACCESS,
                'description' => 'Короткий старт: кабинет, услуги и заявки.',
                'price' => 15000,
                'duration_days' => 3,
                'max_services' => 2,
                'max_orders_per_month' => 5,
                'featured_placement' => false,
                'priority_support' => false,
                'analytics_access' => false,
                'sort_order' => 0,
            ],
            [
                'name' => 'Базовый',
                'slug' => 'basic',
                'type' => SubscriptionPlan::TYPE_ACCESS,
                'description' => 'Для начинающих поставщиков.',
                'price' => 50000,
                'duration_days' => 30,
                'max_services' => 3,
                'max_orders_per_month' => 10,
                'featured_placement' => false,
                'priority_support' => false,
                'analytics_access' => false,
                'sort_order' => 1,
            ],
            [
                'name' => 'Стандартный',
                'slug' => 'standard',
                'type' => SubscriptionPlan::TYPE_ACCESS,
                'description' => 'Для растущего кабинета.',
                'price' => 100000,
                'duration_days' => 30,
                'max_services' => 10,
                'max_orders_per_month' => 50,
                'featured_placement' => false,
                'priority_support' => false,
                'analytics_access' => true,
                'sort_order' => 2,
            ],
            [
                'name' => 'Премиум',
                'slug' => 'premium',
                'type' => SubscriptionPlan::TYPE_ACCESS,
                'description' => 'Без лимитов на месяц.',
                'price' => 200000,
                'duration_days' => 30,
                'max_services' => 0,
                'max_orders_per_month' => 0,
                'featured_placement' => false,
                'priority_support' => true,
                'analytics_access' => true,
                'sort_order' => 3,
            ],
            [
                'name' => 'Годовой премиум',
                'slug' => 'premium-yearly',
                'type' => SubscriptionPlan::TYPE_ACCESS,
                'description' => 'Премиум со скидкой за год.',
                'price' => 2000000,
                'duration_days' => 365,
                'max_services' => 0,
                'max_orders_per_month' => 0,
                'featured_placement' => false,
                'priority_support' => true,
                'analytics_access' => true,
                'sort_order' => 4,
            ],
            // Топ в каталоге (отдельно от кабинета)
            [
                'name' => 'Топ 3 дня',
                'slug' => 'top-3',
                'type' => SubscriptionPlan::TYPE_FEATURED,
                'description' => 'Поднять выбранную услугу в топ каталога на 3 дня.',
                'price' => 25000,
                'duration_days' => 3,
                'max_services' => 1,
                'max_orders_per_month' => 0,
                'featured_placement' => true,
                'priority_support' => false,
                'analytics_access' => false,
                'sort_order' => 10,
            ],
            [
                'name' => 'Топ 7 дней',
                'slug' => 'top-7',
                'type' => SubscriptionPlan::TYPE_FEATURED,
                'description' => 'Неделя в топе для одной услуги.',
                'price' => 45000,
                'duration_days' => 7,
                'max_services' => 1,
                'max_orders_per_month' => 0,
                'featured_placement' => true,
                'priority_support' => false,
                'analytics_access' => false,
                'sort_order' => 11,
            ],
            [
                'name' => 'Топ 14 дней',
                'slug' => 'top-14',
                'type' => SubscriptionPlan::TYPE_FEATURED,
                'description' => 'Две недели в топе, до 2 услуг.',
                'price' => 75000,
                'duration_days' => 14,
                'max_services' => 2,
                'max_orders_per_month' => 0,
                'featured_placement' => true,
                'priority_support' => false,
                'analytics_access' => false,
                'sort_order' => 12,
            ],
            [
                'name' => 'Топ 30 дней',
                'slug' => 'top-30',
                'type' => SubscriptionPlan::TYPE_FEATURED,
                'description' => 'Месяц в топе, до 3 услуг.',
                'price' => 120000,
                'duration_days' => 30,
                'max_services' => 3,
                'max_orders_per_month' => 0,
                'featured_placement' => true,
                'priority_support' => false,
                'analytics_access' => false,
                'sort_order' => 13,
            ],
        ];

        foreach ($plans as $plan) {
            SubscriptionPlan::query()->updateOrCreate(
                ['slug' => $plan['slug']],
                $plan + ['currency' => 'UZS', 'is_active' => true],
            );
        }

        // Old mixed plan → hide, replaced by top-7
        SubscriptionPlan::query()->where('slug', 'week-7')->update([
            'is_active' => false,
            'type' => SubscriptionPlan::TYPE_FEATURED,
            'featured_placement' => true,
        ]);
    }
}
