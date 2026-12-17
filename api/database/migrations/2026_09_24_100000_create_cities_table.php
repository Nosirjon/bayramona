<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cities', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->json('name');
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        $now = now();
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

        DB::table('cities')->insert(array_map(fn ($city) => [
            'slug' => $city[0],
            'name' => json_encode(['ru' => $city[1], 'uz' => $city[2], 'en' => $city[3]], JSON_UNESCAPED_UNICODE),
            'latitude' => $city[4],
            'longitude' => $city[5],
            'sort_order' => $city[6],
            'is_active' => true,
            'created_at' => $now,
            'updated_at' => $now,
        ], $cities));
    }

    public function down(): void
    {
        Schema::dropIfExists('cities');
    }
};
