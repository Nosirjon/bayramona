<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('invitation_templates', function (Blueprint $table) {
            $table->id();
            // Matches the design id in the frontend catalogue; the design itself lives in code.
            $table->string('code', 40)->unique();
            $table->json('name');
            $table->json('lead');
            // Occasions the style is offered for; ignored when is_universal is set.
            $table->json('events');
            $table->boolean('is_universal')->default(false);
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('invitation_templates');
    }
};
