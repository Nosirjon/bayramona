<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('subscriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vendor_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subscription_plan_id')->constrained('subscription_plans')->cascadeOnDelete();
            $table->string('status', 20)->default('pending');
            $table->date('starts_at');
            $table->date('expires_at');
            $table->timestamp('cancelled_at')->nullable();
            $table->unsignedBigInteger('amount_paid')->default(0);
            $table->string('currency', 8)->default('UZS');
            $table->string('payment_method', 40)->nullable();
            $table->string('payment_reference', 190)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index('expires_at');
            $table->index(['vendor_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('subscriptions');
    }
};
