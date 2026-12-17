<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('order_comments', function (Blueprint $table) {
            $table->string('kind', 20)->default('note')->after('user_id');
        });
    }

    public function down(): void
    {
        Schema::table('order_comments', function (Blueprint $table) {
            $table->dropColumn('kind');
        });
    }
};
