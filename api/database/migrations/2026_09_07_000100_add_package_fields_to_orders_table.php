<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('source', 20)->default('direct')->after('payment_status');
            $table->string('package_code', 20)->nullable()->after('source');
            $table->index('package_code');
            $table->index(['source', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropIndex(['package_code']);
            $table->dropIndex(['source', 'created_at']);
            $table->dropColumn(['source', 'package_code']);
        });
    }
};
