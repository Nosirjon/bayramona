<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('invitations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('slug', 180)->unique();
            $table->string('title');
            $table->string('event_type', 40)->default('wedding');
            $table->string('bride_name');
            $table->string('groom_name');
            $table->dateTime('event_at')->nullable();
            $table->string('location_name')->nullable();
            $table->string('address')->nullable();
            $table->string('city')->nullable();
            $table->string('map_url')->nullable();
            $table->string('template', 40)->default('silk');
            $table->text('message')->nullable();
            $table->string('dress_code')->nullable();
            $table->json('schedule')->nullable();
            $table->string('cover_image')->nullable();
            $table->boolean('rsvp_enabled')->default(true);
            $table->boolean('is_published')->default(true);
            $table->unsignedInteger('view_count')->default(0);
            $table->timestamps();

            $table->index(['user_id', 'is_published']);
        });

        Schema::create('invitation_rsvps', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invitation_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('phone')->nullable();
            $table->unsignedTinyInteger('guests_count')->default(1);
            $table->string('status', 20)->default('yes');
            $table->text('note')->nullable();
            $table->string('ip', 45)->nullable();
            $table->timestamps();

            $table->index(['invitation_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('invitation_rsvps');
        Schema::dropIfExists('invitations');
    }
};
