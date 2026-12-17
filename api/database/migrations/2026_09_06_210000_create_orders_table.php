<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('number', 20)->unique();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('service_id')->constrained()->cascadeOnDelete();
            $table->foreignId('vendor_id')->constrained()->cascadeOnDelete();
            $table->string('client_name', 160);
            $table->string('client_phone', 32);
            $table->string('client_phone_digits', 16)->nullable();
            $table->string('client_email', 160)->nullable();
            $table->date('event_date');
            $table->string('event_time', 5)->nullable();
            $table->unsignedInteger('guest_count')->default(0);
            $table->unsignedInteger('hours')->nullable();
            $table->unsignedInteger('days')->nullable();
            $table->unsignedInteger('quantity')->default(1);
            $table->text('notes')->nullable();
            $table->unsignedBigInteger('total_amount')->default(0);
            $table->string('status', 20)->default('pending');
            $table->string('payment_status', 20)->default('unpaid');
            $table->timestamps();

            $table->index(['user_id', 'created_at']);
            $table->index(['vendor_id', 'status']);
            $table->index('client_phone_digits');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};
