<?php

namespace Database\Seeders;

use App\Models\EventType;
use Illuminate\Database\Seeder;

class EventTypeSeeder extends Seeder
{
    public function run(): void
    {
        $types = [
            [
                'code' => 'wedding',
                'slug' => 'wedding',
                'name' => ['ru' => 'Свадьба', 'uz' => 'To‘y', 'en' => 'Wedding'],
                'description' => [
                    'ru' => 'Никох, банкет, келин салом',
                    'uz' => 'Nikoh, banket, kelin salom',
                    'en' => 'Nikoh, banquet, kelin salom',
                ],
                'icon' => 'Heart',
                'sort_order' => 1,
            ],
            [
                'code' => 'kelin-salom',
                'slug' => 'kelin-salom',
                'name' => ['ru' => 'Келин салом', 'uz' => 'Kelin salom', 'en' => 'Kelin salom'],
                'description' => [
                    'ru' => 'Церемония знакомства семей',
                    'uz' => 'Oilalar tanishuvi',
                    'en' => 'Family introduction ceremony',
                ],
                'icon' => 'Sparkles',
                'sort_order' => 2,
            ],
            [
                'code' => 'birthday',
                'slug' => 'birthday',
                'name' => ['ru' => 'День рождения', 'uz' => 'Tug‘ilgan kun', 'en' => 'Birthday'],
                'description' => [
                    'ru' => 'Семейный праздник',
                    'uz' => 'Oilaviy bayram',
                    'en' => 'Family celebration',
                ],
                'icon' => 'Cake',
                'sort_order' => 3,
            ],
            [
                'code' => 'corporate',
                'slug' => 'corporate',
                'name' => ['ru' => 'Корпоратив', 'uz' => 'Korporativ', 'en' => 'Corporate'],
                'description' => [
                    'ru' => 'Деловое событие',
                    'uz' => 'Ish tadbiri',
                    'en' => 'Business event',
                ],
                'icon' => 'Briefcase',
                'sort_order' => 4,
            ],
        ];

        foreach ($types as $type) {
            EventType::query()->updateOrCreate(
                ['code' => $type['code']],
                $type + ['is_active' => true],
            );
        }
    }
}
