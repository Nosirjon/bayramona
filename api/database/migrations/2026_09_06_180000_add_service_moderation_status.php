<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('services', function (Blueprint $table) {
            $table->string('moderation_status', 20)->default('pending')->after('is_active');
            $table->index('moderation_status');
        });

        DB::table('services')->where('is_active', true)->update(['moderation_status' => 'approved']);
        DB::table('services')->where('is_active', false)->update(['moderation_status' => 'pending']);
    }

    public function down(): void
    {
        Schema::table('services', function (Blueprint $table) {
            $table->dropIndex(['moderation_status']);
            $table->dropColumn('moderation_status');
        });
    }
};
