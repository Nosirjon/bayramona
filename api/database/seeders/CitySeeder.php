<?php

namespace Database\Seeders;

use App\Models\City;
use Illuminate\Database\Seeder;

class CitySeeder extends Seeder
{
    public function run(): void
    {
        $cities = [
            ['tashkent', 'Ташкент', 'Toshkent', 'Tashkent', 41.3111, 69.2797, 1],
            ['samarkand', 'Самарканд', 'Samarqand', 'Samarkand', 39.6542, 66.9597, 2],
            ['bukhara', 'Бухара', 'Buxoro', 'Bukhara', 39.7747, 64.4286, 3],
            ['namangan', 'Наманган', 'Namangan', 'Namangan', 40.9983, 71.6726, 4],
            ['andijan', 'Андижан', 'Andijon', 'Andijan', 40.7821, 72.3442, 5],
            ['fergana', 'Фергана', 'Farg‘ona', 'Fergana', 40.3864, 71.7864, 6],
            ['nukus', 'Нукус', 'Nukus', 'Nukus', 42.4531, 59.6078, 7],
            ['urgench', 'Ургенч', 'Urganch', 'Urgench', 41.5504, 60.6314, 8],
            ['karshi', 'Карши', 'Qarshi', 'Karshi', 38.8606, 65.7890, 9],
            ['termez', 'Термез', 'Termiz', 'Termez', 37.2242, 67.2783, 10],
            ['jizzakh', 'Джизак', 'Jizzax', 'Jizzakh', 40.1158, 67.8422, 11],
            ['navoi', 'Навои', 'Navoiy', 'Navoi', 40.1039, 65.3686, 12],
            ['gulistan', 'Гулистан', 'Guliston', 'Gulistan', 40.4897, 68.7842, 13],
        ];

        foreach ($cities as [$slug, $ru, $uz, $en, $lat, $lng, $order]) {
            City::query()->updateOrCreate(
                ['slug' => $slug],
                [
                    'name' => ['ru' => $ru, 'uz' => $uz, 'en' => $en],
                    'latitude' => $lat,
                    'longitude' => $lng,
                    'sort_order' => $order,
                    'is_active' => true,
                ],
            );
        }
    }
}
