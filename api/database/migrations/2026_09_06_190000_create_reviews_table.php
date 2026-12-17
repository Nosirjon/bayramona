<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('services', function (Blueprint $table) {
            $table->unsignedInteger('reviews_count')->default(0)->after('rating');
        });

        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('service_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('rating');
            $table->text('comment');
            $table->string('moderation_status', 20)->default('pending');
            $table->timestamps();

            $table->unique(['user_id', 'service_id']);
            $table->index(['service_id', 'moderation_status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reviews');

        Schema::table('services', function (Blueprint $table) {
            $table->dropColumn('reviews_count');
        });
    }
};
