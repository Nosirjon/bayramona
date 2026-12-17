<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('services', function (Blueprint $table) {
            $table->decimal('cover_focus_x', 5, 2)->default(50)->after('images');
            $table->decimal('cover_focus_y', 5, 2)->default(50)->after('cover_focus_x');
        });
    }

    public function down(): void
    {
        Schema::table('services', function (Blueprint $table) {
            $table->dropColumn(['cover_focus_x', 'cover_focus_y']);
        });
    }
};
