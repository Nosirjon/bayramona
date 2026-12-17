<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('crm_profiles', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->json('name');
            // What an order is called for this line of business ("Съёмка", "Банкет").
            $table->json('noun');
            $table->string('calendar_mode', 20)->default('multi');
            $table->unsignedSmallInteger('capacity_per_day')->nullable();
            $table->json('core_fields');
            $table->json('stages');
            $table->json('fields');
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('categories', function (Blueprint $table) {
            $table->string('crm_profile_code', 40)->nullable()->after('color');
        });

        Schema::table('orders', function (Blueprint $table) {
            // Funnel stage from the service's CRM profile; `status` stays the core state it maps to.
            $table->string('stage', 40)->nullable()->after('status');
            // Values of the profile's extra request fields, keyed by field key.
            $table->json('details')->nullable()->after('notes');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['stage', 'details']);
        });
        Schema::table('categories', function (Blueprint $table) {
            $table->dropColumn('crm_profile_code');
        });
        Schema::dropIfExists('crm_profiles');
    }
};
