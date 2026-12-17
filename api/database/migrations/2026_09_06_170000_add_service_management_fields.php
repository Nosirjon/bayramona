<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('services', function (Blueprint $table) {
            $table->json('additional_info')->nullable()->after('description');
            $table->string('phone', 32)->nullable()->after('city');
            $table->unsignedInteger('min_quantity')->default(1)->after('price_negotiable');
            $table->unsignedInteger('max_quantity')->nullable()->after('min_quantity');
            $table->boolean('requires_date')->default(false)->after('booking_method');
            $table->unsignedSmallInteger('advance_booking_days')->default(1)->after('requires_date');
            $table->json('available_days')->nullable()->after('advance_booking_days');
            $table->string('available_from', 5)->nullable()->after('available_days');
            $table->string('available_to', 5)->nullable()->after('available_from');
            $table->decimal('latitude', 10, 7)->nullable()->after('available_to');
            $table->decimal('longitude', 10, 7)->nullable()->after('latitude');
            $table->json('social_links')->nullable()->after('longitude');
        });
    }

    public function down(): void
    {
        Schema::table('services', function (Blueprint $table) {
            $table->dropColumn([
                'additional_info',
                'phone',
                'min_quantity',
                'max_quantity',
                'requires_date',
                'advance_booking_days',
                'available_days',
                'available_from',
                'available_to',
                'latitude',
                'longitude',
                'social_links',
            ]);
        });
    }
};
